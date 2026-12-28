import { afterEach, describe, expect, it, vi } from 'vitest';
import { hostSave } from '../src/hosted';
import { shelf, storageKept } from '../src/store/shelf';
import { ask, question } from '../src/editor/ui';

const host = (use: () => Promise<unknown>) => vi.stubGlobal('claude', { use });
afterEach(() => vi.unstubAllGlobals());

describe('saving a file from the private page', () => {
  it('hands the file to the page’s host', async () => {
    const save = vi.fn(async () => ({ status: 'saved' }));
    host(async () => ({ save }));
    const data = new Blob(['x']);
    await hostSave(data, 'book.bookpack.zip');
    expect(save).toHaveBeenCalledWith({ filename: 'book.bookpack.zip', data });
  });
  it('says in plain words why nothing was saved', async () => {
    host(async () => ({ save: async () => { throw { code: 'declined' }; } }));
    await expect(hostSave(new Blob(['x']), 'a.zip')).rejects.toThrow('The file was not saved.');
    host(async () => null);
    await expect(hostSave(new Blob(['x']), 'a.zip')).rejects.toThrow('cannot be saved from this view');
  });
});

it('keeps books in memory where the browser has no database', async () => {
  const s = shelf('a', 'b');
  await s.set('one', { n: 1 });
  expect(await s.get('one')).toEqual({ n: 1 });
  expect(await s.keys()).toEqual(['one']);
  await s.del('one');
  expect(await s.values()).toEqual([]);
  expect(storageKept.value).toBe(false);
});

it('asks one question at a time, and a new one answers the last with no', async () => {
  const first = ask('First?', 'Yes');
  const second = ask('Second?', 'Yes');
  expect(await first).toBe(false);
  expect(question.value?.text).toBe('Second?');
  question.value!.answer(true);
  expect(await second).toBe(true);
  expect(question.value).toBeNull();
});
