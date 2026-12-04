import React from 'react';
import { Composition } from 'remotion';
import { StoryboardVideo, DEFAULT_STORYBOARD_PROPS } from './StoryboardVideo.jsx';

export const RemotionRoot = () => {
  return (
    <Composition
      id="StoryboardVideo"
      component={StoryboardVideo}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={150}
      defaultProps={DEFAULT_STORYBOARD_PROPS}
      calculateMetadata={({ props }) => {
        const fps = Number(props && props.fps) || 30;
        const totalFrames = Math.max(30, Math.round(Number(props && props.totalFrames) || 150));
        return {
          width: 1080,
          height: 1920,
          fps,
          durationInFrames: totalFrames
        };
      }}
    />
  );
};
