// Oud Coach TikTok neck animation (tools/tiktok/neck). Props: notes from tools/tiktok/notes_export.mjs (notes.json),
// the length in seconds, and the hook text. Render: see tools/tiktok/neck/README.md.
import React from 'react';
import { Composition } from 'remotion';
import { NeckLesson, NeckProps } from './NeckLesson';

const defaults: NeckProps = { notes: [], durationS: 5, hook: '', example: true };

export const RemotionRoot: React.FC = () => (
  <Composition id="NeckLesson" component={NeckLesson} width={1080} height={1920} fps={60} durationInFrames={300}
    defaultProps={defaults}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.round(props.durationS * 60) })} />
);
