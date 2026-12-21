import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { useGSAP } from '@gsap/react';

// Single registration point for every GSAP plugin used in the project.
gsap.registerPlugin(useGSAP, MorphSVGPlugin, MotionPathPlugin, Flip);

export const registeredPlugins = {
  gsap: gsap.version,
  MorphSVGPlugin: MorphSVGPlugin.version,
  MotionPathPlugin: MotionPathPlugin.version,
  Flip: Flip.version,
} as const;

export { gsap, useGSAP, Flip, MorphSVGPlugin, MotionPathPlugin };
