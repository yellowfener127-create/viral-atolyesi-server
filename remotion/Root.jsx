import React from 'react';
import { Composition } from 'remotion';
import { StoryboardVideo, DEFAULT_STORYBOARD_PROPS } from './StoryboardVideo.jsx';
import { ProfileCover, DEFAULT_PROFILE_COVER_PROPS } from './ProfileCover.jsx';
import { StoryAnimationVideo, DEFAULT_STORY_ANIMATION_PROPS } from './StoryAnimationVideo.jsx';
import { DynamicStoryVideo, DEFAULT_DYNAMIC_STORY_PROPS } from './DynamicStoryHost.jsx';
import { DirectorStageVideo, DEFAULT_DIRECTOR_STAGE_PROPS } from './DirectorStageVideo.jsx';
import { World3DVideo, DEFAULT_WORLD3D_PROPS } from './World3DVideo.jsx';

export const RemotionRoot = () => {
  return (
    <>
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
      <Composition
        id="StoryAnimationVideo"
        component={StoryAnimationVideo}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={180}
        defaultProps={DEFAULT_STORY_ANIMATION_PROPS}
        calculateMetadata={({ props }) => {
          const fps = Number(props && props.fps) || 30;
          const totalFrames = Math.max(30, Math.round(Number(props && props.totalFrames) || 180));
          return {
            width: 1080,
            height: 1920,
            fps,
            durationInFrames: totalFrames
          };
        }}
      />
      <Composition
        id="DynamicStoryVideo"
        component={DynamicStoryVideo}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={150}
        defaultProps={DEFAULT_DYNAMIC_STORY_PROPS}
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
      <Composition
        id="DirectorStageVideo"
        component={DirectorStageVideo}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={180}
        defaultProps={DEFAULT_DIRECTOR_STAGE_PROPS}
        calculateMetadata={({ props }) => {
          const fps = Number(props && props.fps) || 30;
          const totalFrames = Math.max(30, Math.round(Number(props && props.totalFrames) || 180));
          return {
            width: 1080,
            height: 1920,
            fps,
            durationInFrames: totalFrames
          };
        }}
      />
      <Composition
        id="World3DVideo"
        component={World3DVideo}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={360}
        defaultProps={DEFAULT_WORLD3D_PROPS}
        calculateMetadata={({ props }) => {
          const fps = Number(props && props.fps) || 30;
          const totalFrames = Math.max(30, Math.round(Number(props && props.totalFrames) || 360));
          return {
            width: 1080,
            height: 1920,
            fps,
            durationInFrames: totalFrames
          };
        }}
      />
      <Composition
        id="ProfileCover"
        component={ProfileCover}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={30}
        defaultProps={DEFAULT_PROFILE_COVER_PROPS}
      />
    </>
  );
};
