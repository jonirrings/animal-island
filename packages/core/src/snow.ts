/**
 * 雪花参数生成。
 *
 * 上游 Loading 用 `Math.random()` 直接生成 50 片雪花的尺寸、位置、时长与延迟，
 * 服务端与客户端必然不同 —— 静态生成时会把一组随机值写进 HTML，客户端 hydrate
 * 后再算另一组，画面会跳一下。PORTING-PLAN §5.8 要求这类「随机视觉值」收敛：
 * 挂载后再生成，或用固定种子。
 *
 * 这里选固定种子：同一个 `seed` 产出同一组值，服务端与客户端逐位一致，
 * 首帧就有雪花（不需要等挂载），也不需要为此在四框架里各写一份「挂载后才渲染」的分支。
 */

/** 单片雪花的形状与动画参数。 */
export interface Snowflake {
  /** 直径（px），1–6 之间 */
  size: number;
  /** 水平位置（百分比字符串），直接用作 `left` */
  left: string;
  /** 下落一整圈的时长（秒），6–12 之间 */
  duration: number;
  /** 负延迟（秒）：让每片雪花从周期中段起步，首屏即有分布 */
  delay: number;
}

/**
 * mulberry32：32 位状态的小型伪随机数发生器。
 *
 * 选它是因为实现只有几行、确定性强、分布足够均匀；这里只要「看起来随机且可复现」，
 * 不需要密码学强度。
 */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/**
 * 生成 `count` 片雪花。
 *
 * 取值范围与上游一致（尺寸 1–6px、时长 6–12s、延迟为负的整周期），
 * 只是把随机源换成按种子确定生成。
 */
export function createSnowflakes(count: number, seed = 20_240_101): Snowflake[] {
  const random = mulberry32(seed);
  const total = Math.max(0, Math.floor(count));

  return Array.from({ length: total }, () => {
    const size = random() * 5 + 1;
    const duration = random() * 6 + 6;
    return {
      size,
      left: `${random() * 100}%`,
      duration,
      // 负延迟让每片雪花从周期中段开始，首帧就能铺满整屏
      delay: -random() * duration,
    };
  });
}
