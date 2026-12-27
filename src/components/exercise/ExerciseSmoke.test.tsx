import React from 'react';
import { describe, expect, it, vi, beforeAll } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { PolymorphicExercise, ToeicStory } from '../../types/toeic';
import { ExerciseRenderer } from './ExerciseRenderer';
import { ExerciseRunner } from './ExerciseRunner';
import { ToeicStoryPlayer } from '../stories/ToeicStoryPlayer';
import { ErrorBoundary } from '../ui/ErrorBoundary';

const ALL_INTERACTIVE_TYPES: PolymorphicExercise['exerciseType'][] = [
  'tap-what-you-hear',
  'reorder-blocks',
  'spot-the-error',
  'complete-conversation',
  'quick-true-false',
  'highlight-evidence',
  'interactive-story',
  'match-pairs',
  'translate-sentence',
  'fill-gap-tiles',
  'type-missing-word',
  'synonym-sprint',
  'tap-to-speak',
  'visual-match',
];

function readJson<T>(relPath: string): T {
  const full = path.resolve(process.cwd(), relPath);
  return JSON.parse(fs.readFileSync(full, 'utf-8')) as T;
}

beforeAll(() => {
  if (typeof window !== 'undefined') {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    if (typeof window.HTMLElement.prototype.scrollIntoView !== 'function') {
      window.HTMLElement.prototype.scrollIntoView = vi.fn();
    }
  }

  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  }

  if (typeof HTMLMediaElement !== 'undefined') {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  }
});

describe('Exercise & Story smoke tests', () => {
  const exercisesData = readJson<{ exercises: PolymorphicExercise[] }>(
    'public/data/interactive/exercises.json',
  );
  const storiesData = readJson<{ stories: ToeicStory[] }>('public/data/stories/toeic_stories.json');
  const exercises = exercisesData.exercises;
  const stories = storiesData.stories;

  it('mounts 1 real exercise of every interactive type without throwing', () => {
    for (const exType of ALL_INTERACTIVE_TYPES) {
      const sample = exercises.find((e) => e.exerciseType === exType);
      expect(sample, `Missing sample for exercise type ${exType}`).toBeDefined();

      const { container, unmount } = render(
        <ExerciseRenderer
          exercise={sample!}
          value={null}
          onChange={vi.fn()}
          onAutoComplete={vi.fn()}
          onSkipWithoutPenalty={vi.fn()}
          revealed={false}
          disabled={false}
        />,
      );

      expect(container.textContent?.trim().length ?? 0, `Empty render for ${exType}`).toBeGreaterThan(0);
      unmount();
    }
  });

  it('mounts ExerciseRunner cleanly with preloaded path steps', async () => {
    const preloaded = exercises.slice(0, 3).map((ex) => ({
      key: ex.id,
      exerciseType: ex.exerciseType,
      interactive: ex,
    }));

    const { container, unmount } = render(
      <ExerciseRunner
        title="Smoke Lesson"
        mode="path"
        questions={[]}
        preloadedSteps={preloaded}
        nodeId="smoke-node-1"
        onExit={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(container.querySelector('header')).not.toBeNull();
    });
    expect(container.querySelector('[data-testid="hearts-counter"]')).not.toBeNull();
    unmount();
  });

  it('mounts ToeicStoryPlayer cleanly with a real story', () => {
    const sampleStory = stories[0];
    expect(sampleStory).toBeDefined();

    const { unmount } = render(
      <ToeicStoryPlayer
        story={sampleStory}
        onComplete={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    expect(screen.getByTestId('toeic-story-player')).toBeInTheDocument();
    expect(screen.getByText(sampleStory.titleFr)).toBeInTheDocument();
    unmount();
  });

  it('ErrorBoundary catches thrown errors and shows recovery buttons', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const Bomb: React.FC = () => {
      throw new Error('Boom smoke test');
    };

    render(
      <ErrorBoundary onReset={vi.fn()}>
        <Bomb />
      </ErrorBoundary>,
    );

    expect(screen.getByTestId('error-boundary-fallback')).toBeInTheDocument();
    expect(screen.getByText(/Boom smoke test/)).toBeInTheDocument();
    expect(screen.getByTestId('error-boundary-back')).toBeInTheDocument();
    expect(screen.getByTestId('error-boundary-reload')).toBeInTheDocument();
    spy.mockRestore();
  });
});
