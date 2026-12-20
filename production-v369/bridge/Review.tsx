import React from 'react';
import {AbsoluteFill, Composition, OffthreadVideo, Sequence, registerRoot, staticFile} from 'remotion';
import {timeline} from './timeline';

// Imported scene plates: no retiming, scaling, camera manipulation or physics.
const Review: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: 'black'}}>
    {timeline.clips.map((clip) => (
      <Sequence key={clip.id} name={clip.id} from={clip.from} durationInFrames={clip.durationInFrames}>
        <OffthreadVideo src={staticFile(clip.src)} muted
          style={{width: '100%', height: '100%', objectFit: 'contain'}} />
      </Sequence>
    ))}
  </AbsoluteFill>
);

const Root: React.FC = () => (
  <Composition id="EduShortsReview" component={Review}
    durationInFrames={timeline.durationInFrames} fps={timeline.fps}
    width={timeline.width} height={timeline.height} />
);
registerRoot(Root);
