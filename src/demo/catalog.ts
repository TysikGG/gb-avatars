import type { Expression } from '../core';

export const activities: Record<string, string> = {
  idle: 'Idle', listening: 'Listening', thinking: 'Thinking', searching: 'Searching',
  reading: 'Reading', working: 'Working', coding: 'Coding', streaming: 'Speaking',
  waiting: 'Waiting', sleeping: 'Sleeping'
};
export const presentation: Record<string, string> = { showcase: 'Demo Loop', turntable: '360° Rotation' };
export const emotions: (Expression | 'auto')[] = ['auto', 'neutral', 'happy', 'sad', 'angry', 'curious', 'confused',
  'sleepy', 'surprised', 'suspicious', 'shy', 'scared', 'calm', 'squinted', 'inspecting'];
export const title = (id: string) => id.charAt(0).toUpperCase() + id.slice(1);
