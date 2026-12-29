import { ALL_BUILTIN_SHAPES, EXPRESSIONS, RECIPES_STATES, type AvatarOptions } from '../core';
import { mergeConfig, getEngineConfig, getConfigDiff } from '../core/config';

export function readPreset(): AvatarOptions {
  const raw = new URLSearchParams(location.hash.slice(1)).get('avatar');
  if (!raw) return {};
  try {
    const data = JSON.parse(raw);
    const config = mergeConfig(getEngineConfig(), data.config);
    return {
      seed: typeof data.seed === 'string' ? data.seed : undefined,
      shape: typeof data.shape === 'string' && (ALL_BUILTIN_SHAPES.includes(data.shape) || /^\s*(<|[Mm]\s*[\d.-])/.test(data.shape))
        ? data.shape : undefined,
      color: /^#[\da-f]{6}$/i.test(data.color) ? data.color : undefined,
      expression: EXPRESSIONS.includes(data.expression) ? data.expression : 'neutral',
      state: Object.hasOwnProperty.call(RECIPES_STATES, data.state) ? data.state : 'idle',
      config: getConfigDiff(config) ?? undefined
    };
  } catch { return {}; }
}
