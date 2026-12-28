import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { VocabPage } from './VocabPage';
import { db, getVocabStatusMap } from '../db/database';

const ROOT = path.resolve(__dirname, '../..');
const tslJson = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'public/data/vocab/tsl_vocab.json'), 'utf-8'),
);

describe('VocabPage Quizlet-style refactor (1250 words)', () => {
  beforeEach(async () => {
    await db.vocabStatus.clear();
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

  it('exposes all 1250 TSL words and persists À revoir / Je connais piles in Dexie', async () => {
    render(
      <VocabPage
        userStats={null}
        onStatsChanged={() => {}}
        onOpenStats={() => {}}
        onOpenSettings={() => {}}
      />,
    );

    // Must show all 1250 words, NEVER capped at 25
    await waitFor(() => {
      expect(screen.getByTestId('vocab-card-counter').textContent).toContain('Carte 1 / 1250');
    });
    expect(screen.getByRole('button', { name: /Liste \(1250\)/i })).toBeTruthy();

    // Mark first word as "À revoir"
    fireEvent.click(screen.getByTestId('vocab-btn-review'));

    await waitFor(() => {
      expect(screen.getByTestId('vocab-tab-review').textContent).toContain('À revoir (1)');
      expect(screen.getByTestId('vocab-tab-unknown').textContent).toContain('À apprendre (1249)');
    });

    // Switch to "À revoir (1)" tab -> strictly 1 card in pile
    fireEvent.click(screen.getByTestId('vocab-tab-review'));
    await waitFor(() => {
      expect(screen.getByTestId('vocab-card-counter').textContent).toContain('Carte 1 / 1');
    });

    // Mark that card as "Je connais" -> moves to Connus (1)
    fireEvent.click(screen.getByTestId('vocab-btn-known'));
    await waitFor(() => {
      expect(screen.getByTestId('vocab-tab-known').textContent).toContain('Connus (1)');
      expect(screen.getByTestId('vocab-tab-review').textContent).toContain('À revoir (0)');
    });

    const persisted = await getVocabStatusMap();
    expect(Object.values(persisted)).toContain('known');
  });
});
