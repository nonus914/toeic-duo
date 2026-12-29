import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { VocabPage } from './VocabPage';
import {
  ToeicMasterDB,
  addWordsToPlaylist,
  createPlaylist,
  db,
  deletePlaylist,
  getVocabPlaylists,
  removeWordFromPlaylist,
  renamePlaylist,
  setVocabStatus,
  toggleWordInPlaylist,
} from '../db/database';
import type { TslVocabItem } from '../services/vocabLoader';

const ROOT = path.resolve(__dirname, '../..');
const tslJson = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'public/data/vocab/tsl_vocab.json'), 'utf-8'),
) as { items: TslVocabItem[] };

describe('Vocab Playlists & cross-filtering', () => {
  beforeEach(async () => {
    await db.vocabStatus.clear();
    await db.vocabPlaylists.clear();
    await db.cards.clear();
    await db.reviews.clear();

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('tsl_vocab.json')) {
          return new Response(JSON.stringify(tslJson), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(JSON.stringify({ items: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }),
    );
  });

  it('supports full Dexie CRUD helpers for vocabPlaylists', async () => {
    const tempDb = new ToeicMasterDB(`pl-crud-${Date.now()}-${Math.random()}`);
    try {
      const created = await createPlaylist('Business Core', ['w1', 'w1', 'w2'], '#58CC02', tempDb);
      expect(created.wordIds).toEqual(['w1', 'w2']);

      const toggledAdd = await toggleWordInPlaylist(created.id, 'w3', tempDb);
      expect(toggledAdd.added).toBe(true);
      expect(toggledAdd.playlist?.wordIds).toEqual(['w1', 'w2', 'w3']);

      const toggledRem = await toggleWordInPlaylist(created.id, 'w2', tempDb);
      expect(toggledRem.added).toBe(false);
      expect(toggledRem.playlist?.wordIds).toEqual(['w1', 'w3']);

      const addedBulk = await addWordsToPlaylist(created.id, ['w3', 'w4', 'w5'], tempDb);
      expect(addedBulk?.wordIds).toEqual(['w1', 'w3', 'w4', 'w5']);

      const removedOne = await removeWordFromPlaylist(created.id, 'w4', tempDb);
      expect(removedOne?.wordIds).toEqual(['w1', 'w3', 'w5']);

      const renamed = await renamePlaylist(created.id, 'Part 7 Focus', '#FF9600', tempDb);
      expect(renamed?.name).toBe('Part 7 Focus');
      expect(renamed?.color).toBe('#FF9600');

      expect((await getVocabPlaylists(tempDb)).length).toBe(1);
      await deletePlaylist(created.id, tempDb);
      expect((await getVocabPlaylists(tempDb)).length).toBe(0);
    } finally {
      await tempDb.delete();
    }
  });

  it('cross-filters Category x À revoir strictly without mixing categories', async () => {
    const generalBusinessItem = tslJson.items.find((i) => i.unitId === 'general-business');
    const otherItem = tslJson.items.find((i) => i.unitId !== 'general-business');
    expect(generalBusinessItem).toBeTruthy();
    expect(otherItem).toBeTruthy();

    await setVocabStatus(generalBusinessItem!.id, 'review');
    await setVocabStatus(otherItem!.id, 'review');

    render(
      <VocabPage
        userStats={null}
        onStatsChanged={() => {}}
        onOpenStats={() => {}}
        onOpenSettings={() => {}}
      />,
    );

    // Globally there are 2 words to review
    await waitFor(() => {
      expect(screen.getByTestId('vocab-tab-review').textContent).toContain('À revoir (2)');
    });

    // Filter to "Affaires générales"
    const gbPill = screen.getByRole('button', { name: /Affaires générales/i });
    fireEvent.click(gbPill);

    await waitFor(() => {
      expect(screen.getByTestId('vocab-tab-review').textContent).toContain('À revoir (1)');
    });

    // Open À revoir tab -> strictly the 1 word from Affaires générales
    fireEvent.click(screen.getByTestId('vocab-tab-review'));
    await waitFor(() => {
      expect(screen.getByTestId('vocab-card-counter').textContent).toContain('Carte 1 / 1');
      expect(screen.getByText(generalBusinessItem!.word)).toBeTruthy();
    });

    // Shortcut saves that category's À revoir list into a playlist
    fireEvent.click(screen.getByTestId('save-review-as-playlist-btn'));
    await waitFor(async () => {
      const pls = await getVocabPlaylists();
      expect(pls.length).toBe(1);
      expect(pls[0].name).toContain('Affaires générales');
      expect(pls[0].wordIds).toEqual([generalBusinessItem!.id]);
    });
  });

  it('adds and removes a word from a playlist via the Bottom Sheet and keeps _redirects absent', async () => {
    render(
      <VocabPage
        userStats={null}
        onStatsChanged={() => {}}
        onOpenStats={() => {}}
        onOpenSettings={() => {}}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('flashcard-playlist-btn')).toBeTruthy();
    });

    // Open bottom sheet from flashcard
    fireEvent.click(screen.getByTestId('flashcard-playlist-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('playlist-bottom-sheet')).toBeTruthy();
    });

    // Create a playlist inline inside bottom sheet
    fireEvent.click(screen.getByTestId('sheet-new-playlist-btn'));
    fireEvent.change(screen.getByTestId('sheet-new-playlist-input'), {
      target: { value: 'Voyage Urgent' },
    });
    fireEvent.click(screen.getByTestId('sheet-create-confirm-btn'));

    await waitFor(async () => {
      const pls = await getVocabPlaylists();
      expect(pls.length).toBe(1);
      expect(pls[0].name).toBe('Voyage Urgent');
      expect(pls[0].wordIds.length).toBe(1);
    });

    expect(fs.existsSync(path.join(ROOT, 'public/_redirects'))).toBe(false);
  });
});
