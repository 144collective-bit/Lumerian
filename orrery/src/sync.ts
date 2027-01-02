// Optional accounts: charts, journal and location follow a signed-in person across devices.
// Nothing here runs, and nothing leaves the device, until someone signs in.
import type { SupabaseClient, Session } from '@supabase/supabase-js';
import { ask, choose, toast } from './modal';
import { merge, rest, whose, type Copy } from './merge';

const URL = 'https://ebrbdgkvdhcmqrppjuvj.supabase.co';
const KEY = 'sb_publishable_WjOLrdiGtpZV40VxvaGDCw_ww8M_Ylk'; // publishable key: safe to ship, access is limited by row-level security
const SYNCED = ['orrery.charts', 'orrery.journal', 'orrery.loc', 'orrery.readings', 'orrery.profile', 'orrery.library', 'orrery.progress'];
const META = 'orrery.sync';
/** What a public profile shows (made by src/me/face.ts, which is only loaded where there is an account to share from). */
type FaceOf = () => object;
/** Someone's shared profile by its link's code: null when there is none, or it is private. Throws when out of reach. */
export async function sharedProfile(h: string): Promise<{ name: string; data: unknown } | null> {
  const res = await fetch(`${URL}/rest/v1/rpc/shared_profile`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ h }) });
  if (!res.ok) throw new Error(String(res.status));
  return ((await res.json()) as { name: string; data: unknown }[])[0] ?? null;
}
/**
 * A sign-in link brings the session back in the address (#access_token=…). The app rewrites the address for its
 * own links as soon as it starts, so the tokens are taken here, when this module first loads, and the address cleaned.
 */
const RETURNED = (() => {
  try {
    const h = new URLSearchParams(location.hash.slice(1));
    if (!h.get('access_token') && !h.get('error_description')) return null;
    history.replaceState(null, '', location.pathname + location.search);
    return { access: h.get('access_token'), refresh: h.get('refresh_token'), error: h.get('error_description') };
  } catch { return null; }
})();

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* storage unavailable */ } };
/** Everything that syncs, as one string; comparing two of these tells whether anything changed. */
const snapshot = () => JSON.stringify(SYNCED.map((k) => read(k)));
/** What syncs, as it stands on this device, and as the account's row holds it. */
const here = (): Copy => Object.fromEntries(SYNCED.map((k) => [k, read(k)]));
const held = (data: unknown): Copy => Object.fromEntries(SYNCED.map((k) => [k, (data as Copy | null)?.[k] ?? null]));
const snapOf = (c: Copy) => JSON.stringify(SYNCED.map((k) => c[k]));
/** What this device and the account last agreed on: whose account, everything that syncs, and the moment. `off`: the account's copy
 *  was deleted, so nothing is sent until the person asks to sync again. */
interface Meta { user?: string; snap?: string; remoteAt?: string; off?: true }
const readMeta = (): Meta => { try { return JSON.parse(read(META) ?? '{}') ?? {}; } catch { return {}; } };
/** Whether this device holds anything someone made here, which taking the account's copy would replace. Reading in the
 *  Library is not counted, since it is joined rather than replaced. */
const hasData = () => {
  const j = (k: string, d: string) => { try { return JSON.parse(read(k) ?? d) ?? JSON.parse(d); } catch { return JSON.parse(d); } };
  const profile = j('orrery.profile', '{}');
  return (j('orrery.charts', '{}').charts?.length ?? 0) > 0 || Object.keys(j('orrery.journal', '{}')).length > 0
    || (profile.events?.length ?? 0) > 0 || (profile.todos?.length ?? 0) > 0 || (profile.starred?.length ?? 0) > 0 || !!profile.name
    || (j('orrery.readings', '[]').length ?? 0) > 0 || read('orrery.loc') !== null
    || Object.keys(j('orrery.progress', '{}').log ?? {}).length > 0 || Object.keys(j('orrery.progress', '{}').lessons ?? {}).length > 0 || (j('orrery.progress', '{}').learn?.xp ?? 0) > 0;
};
/** Two timestamps name the same moment: the server may write "+00:00" where this device wrote "Z". */
const sameTime = (a?: string | null, b?: string | null) => !!a && !!b && Date.parse(a) === Date.parse(b);

export class Account {
  private client: SupabaseClient | null = null;
  private session: Session | null = null;
  private message = '';
  private email = '';   // kept across redraws so a failed attempt never clears what was typed
  private busy = false;
  /** Signing in with a password rather than an emailed link. */
  private withPassword = false;
  /** Called when someone signs in or out, so other parts of the app can update. */
  onChange: (() => void) | null = null;
  private timer = 0;
  private lastSync: Date | null = null;
  /** A copy has yet to be chosen: nothing is uploaded until it is, or the device's copy would win by default. */
  private undecided = false;
  /** One sync at a time: a question may be waiting for its answer. */
  private syncing = false;
  /** Load the page again when the account brings something new. The Library, which takes up its own data as it changes, does without. */
  reloads = true;

  /** The signed-in email address, or null when signed out. */
  get user(): string | null { return this.session?.user.email ?? null; }

  constructor(private el: HTMLElement, private faceOf?: FaceOf) {
    el.addEventListener('click', (e) => void this.onClick(e));
    el.addEventListener('submit', (e) => { e.preventDefault(); if (this.withPassword) void this.signIn(false); else void this.sendLink(); });
    this.render();
    // Only wake the account system if this device has signed in before.
    if (RETURNED || Object.keys(localStorage).some((k) => k.startsWith('sb-') && k.endsWith('-auth-token'))) void this.connect();
  }

  private async connect(): Promise<SupabaseClient> {
    if (this.client) return this.client;
    const { createClient } = await import('@supabase/supabase-js');
    this.client = createClient(URL, KEY, { auth: { detectSessionInUrl: false } });
    if (RETURNED?.access && RETURNED.refresh) {
      const { error } = await this.client.auth.setSession({ access_token: RETURNED.access, refresh_token: RETURNED.refresh });
      this.message = error ? 'That sign-in link did not work: ' + error.message : '';
    } else if (RETURNED?.error) this.message = 'That sign-in link did not work: ' + RETURNED.error.replace(/\+/g, ' ') + '. Ask for a new one.';
    const { data } = await this.client.auth.getSession();
    this.session = data.session;
    if (RETURNED?.access && this.session) toast(`Signed in as ${this.session.user.email}`);
    this.client.auth.onAuthStateChange((_event, session) => { const was = !!this.session; this.session = session; if (was !== !!session) { this.render(); this.onChange?.(); } });
    this.onChange?.();
    this.render();
    if (this.session) { await this.reconcile(); this.watch(); }
    return this.client;
  }

  /** Whether syncing rests because this person's copy was deleted, here or on another device. */
  private off(): boolean { const m = readMeta(); return !!m.off && m.user === this.session?.user.id; }

  private render() {
    const s = this.session;
    this.el.innerHTML = s
      ? `<p class="loc-now">${esc(s.user.email ?? 'Signed in')}</p>
         ${this.off() ? '<p class="note">Syncing is off. The copy in your account was deleted, and nothing is sent from this device until you choose Sync now.</p>' : `<p class="note">${this.lastSync ? `Synced ${this.lastSync.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}. ` : ''}Your profile, charts, journal, calendar, readings, library and location sync to your account. Only you can read them, apart from the few things on your profile if you make it public.</p>`}
         ${this.message ? `<p class="note warn">${esc(this.message)}</p>` : ''}
         <div class="btn-row"><button data-act="sync">Sync now</button><button data-act="signout">Sign out</button><button data-act="wipe">Delete cloud copy</button></div>`
      : `<p class="note">Optional. Sign in to keep your profile, charts, journal, calendar, readings and library in step across devices. They are stored privately, and only your account can read them.</p>
         <form class="account-form" novalidate><label>Email<input name="email" type="email" autocomplete="email" value="${esc(this.email)}" required></label>
           ${this.withPassword ? `<label>Password<input name="password" type="password" autocomplete="current-password" minlength="8" required></label>` : ''}
           ${this.message ? `<p class="note ${this.message.startsWith('Check') ? '' : 'warn'}">${esc(this.message)}</p>` : ''}
           ${this.withPassword
             ? `<div class="btn-row"><button type="submit" class="primary" ${this.busy ? 'disabled' : ''}>Sign in</button><button type="button" data-act="signup" ${this.busy ? 'disabled' : ''}>Create account</button><button type="button" data-act="forgot">Forgot password</button></div>
                <button type="button" class="link" data-act="mode">Email me a sign-in link instead</button>`
             : `<div class="btn-row"><button type="submit" class="primary" ${this.busy ? 'disabled' : ''}>Email me a sign-in link</button></div>
                <p class="note">No password needed: open the link on this device and you are in. A new account is made the first time. <button type="button" class="link" data-act="mode">Use a password</button></p>`}</form>`;
  }

  private fields() {
    const f = this.el.querySelector('form');
    if (!f) return { email: this.email, password: '' };
    const d = new FormData(f);
    this.email = String(d.get('email') ?? '').trim();
    return { email: this.email, password: String(d.get('password') ?? '') };
  }
  private say(m: string) { this.fields(); this.message = m; this.busy = false; this.render(); }

  private async signIn(create: boolean) {
    const { email, password } = this.fields();
    if (!/^\S+@\S+\.\S+$/.test(email)) return this.say('Enter your email address.');
    if (password.length < 8) return this.say('Use a password of at least 8 characters.');
    this.busy = true; this.message = create ? 'Creating your account…' : 'Signing in…'; this.render();
    try {
      const client = await this.connect();
      const { data, error } = create
        ? await client.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } })
        : await client.auth.signInWithPassword({ email, password });
      if (error) return this.say(error.message);
      if (!data.session) return this.say('Almost there: open the confirmation email we just sent, then come back and sign in.');
      this.session = data.session; this.message = ''; this.busy = false; this.render(); this.onChange?.();
      await this.reconcile(); this.watch();
    } catch { this.say('The account service could not be reached. Check the connection and try again.'); }
  }

  /** Email a one-time sign-in link; the first one for an address also makes its account. Returns an error, or null. */
  async sendLink(address?: string): Promise<string | null> {
    const email = address ?? this.fields().email;
    if (!/^\S+@\S+\.\S+$/.test(email)) { if (!address) this.say('Enter your email address.'); return 'Enter your email address.'; }
    this.email = email;
    if (!address) { this.busy = true; this.message = 'Sending…'; this.render(); }
    try {
      const client = await this.connect();
      const { error } = await client.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true } });
      const m = error ? error.message : `Check your email: a sign-in link is on its way to ${email}.`;
      if (!address) this.say(m);
      return error ? error.message : null;
    } catch {
      if (!address) this.say('The account service could not be reached. Check the connection and try again.');
      return 'The account service could not be reached.';
    }
  }

  private async onClick(e: Event) {
    const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
    if (act === 'mode') { this.fields(); this.withPassword = !this.withPassword; this.message = ''; this.render(); return; }
    if (act === 'signup') await this.signIn(true);
    else if (act === 'forgot') {
      const { email } = this.fields();
      if (!/^\S+@\S+\.\S+$/.test(email)) return this.say('Enter your email address first.');
      try { const c = await this.connect(); const { error } = await c.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }); this.say(error ? error.message : 'If that address has an account, a reset link is on its way.'); }
      catch { this.say('The account service could not be reached.'); }
    } else if (act === 'signout') { clearInterval(this.timer); await this.client?.auth.signOut({ scope: 'local' }); /* local: signs out even offline */ this.session = null; this.message = ''; /* META stays: signing in again goes on from there */ this.render(); this.onChange?.(); toast('Signed out. Your data stays on this device.'); }
    else if (act === 'sync') { if (this.off()) write(META, JSON.stringify({ user: this.session!.user.id } satisfies Meta)); await this.reconcile(); toast(this.message ? 'Sync failed' : 'Synced'); }
    else if (act === 'wipe') {
      if (!(await ask('Delete everything held in your account: your profile, charts, journal, calendar, readings, library and location? A public profile becomes private too. What is on your devices is kept, and syncing stops until you choose Sync now.', 'Delete cloud copy'))) return;
      while (this.syncing) await new Promise((done) => setTimeout(done, 100)); // an upload under way would land after the deletion
      const user = this.session!.user.id, was = read(META);
      this.syncing = true;
      write(META, JSON.stringify({ user, off: true } satisfies Meta));
      let failed = '';
      try {
        const pub = await this.client!.from('public_profiles').delete().eq('user_id', user);
        const { error } = pub.error ? pub : await this.client!.from('user_data').delete().eq('user_id', user);
        failed = error?.message ?? '';
      } catch { failed = 'The account service could not be reached. Check the connection and try again.'; }
      finally { this.syncing = false; }
      if (failed) write(META, was); else this.lastSync = null;
      this.message = failed && `Your cloud copy was not deleted: ${failed}`; this.render(); if (!failed) toast('Cloud copy deleted');
    }
  }

  private async push(): Promise<boolean> {
    // the snapshot is of exactly what is sent, so an edit made while the upload is in flight still counts as unsent
    const snap = snapshot(), data = Object.fromEntries(SYNCED.map((k) => [k, read(k)]));
    const stamp = new Date().toISOString();
    const { error } = await this.client!.from('user_data').upsert({ user_id: this.session!.user.id, data, updated_at: stamp });
    if (error) { this.message = 'Could not save to your account: ' + error.message; return false; }
    write(META, JSON.stringify({ user: this.session!.user.id, snap, remoteAt: stamp }));
    this.message = ''; this.lastSync = new Date();
    void this.refreshFace();
    return true;
  }

  // ---------- the public profile ----------
  private async faceRow() {
    const make = this.faceOf ?? (await import('./me/face')).makeFace;
    let name = ''; try { name = String(JSON.parse(read('orrery.profile') ?? '{}')?.name ?? '').slice(0, 40); } catch { /* no name */ }
    return { name, data: make(), updated_at: new Date().toISOString() };
  }
  /** Bring a public profile up to date. A private one has no row, so this changes nothing. */
  private async refreshFace() {
    try { await this.client!.from('public_profiles').update(await this.faceRow()).eq('user_id', this.session!.user.id); } catch { /* the next sync tries again */ }
  }
  /** Bring the public profile up to date now, and say whether it worked. */
  async reshare(): Promise<boolean> {
    if (!this.client || !this.session) return false;
    try { const { error } = await this.client.from('public_profiles').update(await this.faceRow()).eq('user_id', this.session.user.id); return !error; } catch { return false; }
  }
  /** The code in this person's public link, null while the profile is private, or undefined if it cannot be told. */
  async shared(): Promise<string | null | undefined> {
    if (!this.client || !this.session) return undefined;
    try { const { data, error } = await this.client.from('public_profiles').select('handle').eq('user_id', this.session.user.id).maybeSingle(); return error ? undefined : data?.handle ?? null; } catch { return undefined; }
  }
  /** Make the profile public (its new code) or private (null: the shared copy is deleted, and its link with it). Undefined if it failed. */
  async share(on: boolean): Promise<string | null | undefined> {
    if (!this.client || !this.session) return undefined;
    const user_id = this.session.user.id, table = this.client.from('public_profiles');
    try {
      if (!on) { const { error } = await table.delete().eq('user_id', user_id); return error ? undefined : null; }
      const { data, error } = await table.insert({ user_id, ...(await this.faceRow()) }).select('handle').single();
      return error ? await this.shared() || undefined : data.handle; // already public from another device: keep that link
    } catch { return undefined; }
  }

  /** Bring this device and the account into agreement. Reading and badges are joined (merge.ts); for the rest it asks
   *  only when both have changed. */
  private async reconcile() {
    if (!this.client || !this.session || this.syncing || this.off()) return;
    this.syncing = true;
    try { await this.agree(); } finally { this.syncing = false; }
    this.render();
  }
  private async agree() {
    this.undecided = false;
    const user = this.session!.user.id;
    const { data: row, error } = await this.client!.from('user_data').select('data, updated_at').eq('user_id', user).maybeSingle();
    if (error) { this.message = 'Could not reach your account: ' + error.message; return; }
    const meta = readMeta(), another = !!meta.user && meta.user !== user; // what is here was kept for someone else's account
    if (!row) {
      // there was a copy when this device last synced: it was deleted on another, and is not to come back from here
      if (!another && meta.remoteAt) { write(META, JSON.stringify({ user, off: true } satisfies Meta)); this.lastSync = null; this.message = ''; return; }
      await this.push(); return;
    }
    if (!another && sameTime(row.updated_at, meta.remoteAt)) { if (snapshot() !== meta.snap) await this.push(); else this.lastSync = new Date(); return; }

    // the account holds something this device has not seen
    const theirs = held(row.data), was: (string | null)[] | null = !another && meta.snap ? JSON.parse(meta.snap) : null;
    const base = was && Object.fromEntries(SYNCED.map((k, i) => [k, was[i] ?? null]));
    let side = another ? 'ask' as const : whose(here(), theirs, base);
    if (side === 'ask' && !hasData() && !(another && read('orrery.library'))) side = 'theirs';
    if (side === 'ask') {
      const cloud = await choose(another ? 'This device holds someone else’s charts, journal or reading. Which should be kept in your account?'
        : 'Your account and this device hold different charts or journal entries. Which should be kept? Your reading in the Library is kept from both.', 'Use the account’s copy', 'Keep this device’s copy', true);
      // dismissed: change nothing on either side, and ask again at the next sync
      if (cloud === null) { this.undecided = true; this.message = 'Not synced: choose which copy to keep with Sync now.'; return; }
      side = cloud ? 'theirs' : 'mine';
    }
    window.dispatchEvent(new Event('orrery:flush')); // the Library writes what it was about to
    const mine = here(), both = another ? (side === 'mine' ? mine : theirs) : merge(mine, theirs, base, side);
    const fresh = SYNCED.filter((k) => both[k] !== mine[k]);
    for (const k of fresh) write(k, both[k]);
    // agreed on what the account holds, before anything joined to it is sent: if that fails, the next sync counts nothing twice
    write(META, JSON.stringify({ user, snap: snapOf(theirs), remoteAt: row.updated_at } satisfies Meta));
    this.message = ''; this.lastSync = new Date();
    if (snapshot() !== snapOf(theirs)) await this.push();
    if (this.reloads && rest(both) !== rest(mine)) { location.reload(); return; }
    // this page takes up the change as it would one from another tab
    for (const key of fresh) window.dispatchEvent(new StorageEvent('storage', { key }));
  }

  /** While signed in, save changes a few seconds after they are made. */
  private watch() {
    clearInterval(this.timer);
    this.timer = window.setInterval(() => {
      if (!this.session || document.hidden || this.undecided || this.off()) return;
      // not while something is being typed: what another device changed may load the page again
      if (document.activeElement?.matches('input, textarea, [contenteditable]')) return;
      // by way of the account, so that what another device has saved meanwhile is joined and never written over
      if (snapshot() !== readMeta().snap) void this.reconcile().catch(() => { /* out of reach: tried again shortly */ });
    }, 6000);
  }
}
