/**
 * Progress 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 progress 一个组件的形态展示。
 */

import {
  Button,
  Progress,
} from '@animal-island/react';
import { useState, useEffect } from 'react';
import { label, row, box } from './shared';

export default function ProgressExample() {
  return (
    <>
      <ProgressScenarios />
      {label('基础用法（25 / 50 / 100）')}
      {box(
        { display: 'grid', gap: 10, width: '100%' },
        <>
          <Progress percent={25} />
          <Progress percent={50} />
          <Progress percent={100} />
        </>,
      )}
      <ControlledProgress />
      {label('size 尺寸')}
      {box(
        { display: 'grid', gap: 10, width: '100%' },
        <>
          <Progress percent={40} size="small" />
          <Progress percent={60} size="middle" />
          <Progress percent={80} size="large" />
        </>,
      )}
      {label('wave 波浪装饰')}
      <Progress percent={35} wave />
      {label('infoPosition 文字位置')}
      {box(
        { display: 'grid', gap: 10, width: '100%' },
        <>
          <Progress percent={50} infoPosition="right" />
          <Progress percent={50} infoPosition="top" />
          <Progress percent={50} infoPosition="inside" />
        </>,
      )}
      {label('variant 场景图（4 种全展开）')}
      {box(
        { display: 'grid', gap: 10, width: '100%' },
        <>
          <Progress percent={70} variant="sweet-corner" />
          <Progress percent={70} variant="forest-grove" />
          <Progress percent={70} variant="starry-camp" />
          <Progress percent={70} variant="coffee-break" />
        </>,
      )}
      {label('tone 预设配色（mint / yellow / green / brown / pink）')}
      {box(
        { display: 'grid', gap: 10, width: '100%' },
        <>
          <Progress percent={70} tone="mint" />
          <Progress percent={70} tone="yellow" />
          <Progress percent={70} tone="green" />
          <Progress percent={70} tone="brown" />
          <Progress percent={70} tone="pink" />
        </>,
      )}
      {label('tone 的完成态（100% 各自提亮）')}
      {box(
        { display: 'grid', gap: 10, width: '100%' },
        <>
          <Progress percent={100} tone="yellow" />
          <Progress percent={100} tone="green" />
          <Progress percent={100} tone="brown" />
          <Progress percent={100} tone="pink" />
        </>,
      )}
      {label('完成态 / 自定义颜色')}
      {box(
        { display: 'grid', gap: 10, width: '100%' },
        <>
          <Progress percent={100} />
          <Progress percent={45} color="#889df0" />
        </>,
      )}
      {label('duration=0 关闭动画 / showInfo=false 只渲染条')}
      {box(
        { display: 'grid', gap: 10, width: '100%' },
        <>
          <Progress percent={65} duration={0} />
          <Progress percent={65} showInfo={false} />
        </>,
      )}
      {label('infoFormat 自定义文案')}
      {box(
        { display: 'grid', gap: 10, width: '100%' },
        <>
          <Progress percent={60} infoFormat={(percent) => `${percent / 10} / 10 任务`} />
          <Progress percent={72} infoFormat={(percent) => `经验 ${percent}/100`} />
        </>,
      )}
      <ProgressAppearance />
    </>
  );
}

function ProgressScenarios() {
  const [uploadPercent, setUploadPercent] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [expPercent, setExpPercent] = useState(72);

  useEffect(() => {
    if (!uploading) return;
    const timer = window.setInterval(() => {
      setUploadPercent((value) => {
        if (value >= 100) {
          window.setTimeout(() => setUploading(false), 600);
          return 100;
        }
        return value + 5;
      });
    }, 220);
    return () => window.clearInterval(timer);
  }, [uploading]);

  return (
    <>
      {label('经典场景 — 上传 / 经验 / 任务')}
      {box(
        { display: 'grid', gap: 18, width: '100%', maxWidth: 560 },
        <>
          <div>
            <div style={{ fontSize: 12, color: '#9f927d', marginBottom: 4, fontWeight: 600 }}>岛屿截图上传</div>
            <Progress
              percent={uploadPercent}
              infoFormat={(percent) => (percent >= 100 ? '上传完成 ✓' : `${Math.round(percent)}%`)}
            />
            <div style={{ marginTop: 8 }}>
              <Button
                size="small"
                type="primary"
                disabled={uploading}
                onClick={() => {
                  setUploadPercent(0);
                  setUploading(true);
                }}
              >
                {uploading ? '上传中…' : '开始上传'}
              </Button>
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#9f927d', marginBottom: 4, fontWeight: 600 }}>岛屿评价经验</div>
            <Progress
              percent={expPercent}
              infoFormat={(percent) => `${Math.round((percent / 100) * 5000)} / 5000 星`}
            />
            <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
              <Button size="small" onClick={() => setExpPercent((value) => Math.max(0, value - 10))}>−10</Button>
              <Button size="small" onClick={() => setExpPercent((value) => Math.min(100, value + 10))}>+10</Button>
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#9f927d', marginBottom: 4, fontWeight: 600 }}>今日 DIY 任务</div>
            <Progress percent={60} infoFormat={(percent) => `${Math.round((percent / 100) * 10)} / 10`} />
          </div>
        </>,
      )}
    </>
  );
}

function ControlledProgress() {
  const [percent, setPercent] = useState(40);
  return (
    <>
      {label('受控 percent')}
      {row(
        <>
          <Button size="small" onClick={() => setPercent((value) => Math.max(0, value - 10))}>-10</Button>
          <Button size="small" onClick={() => setPercent((value) => Math.min(100, value + 10))}>+10</Button>
        </>,
      )}
      <Progress percent={percent} />
    </>
  );
}

/**
 * 配色与海浪的独立演示，沿用参考站的结构。
 *
 * 自带一套 percent / animated 状态，不与上面的滑块共用 —— 这个区块要验证的是
 * 「起点 0%、中间 45%、完成 100%」三态下自定义颜色与海浪的表现：
 * 自定义色在完成时保持原色，海浪在 0% / 100% 自动静止。
 */
function ProgressAppearance() {
  const [percent, setPercent] = useState(45);
  const [animated, setAnimated] = useState(true);

  return (
    <>
      {label('进度配色与海浪（可控制）')}
      {row(
        <>
          {[0, 45, 100].map((value) => (
            <Button key={value} size="small" onClick={() => setPercent(value)}>
              {value}%
            </Button>
          ))}
          <Button size="small" onClick={() => setAnimated(!animated)}>
            {animated ? '暂停海浪' : '播放海浪'}
          </Button>
        </>,
      )}
      {label('自定义颜色，完成后保持原色')}
      {box(
        { display: 'grid', gap: 14, width: '100%', maxWidth: 720 },
        <>
          <Progress percent={percent} color="#e59266" ariaLabel="蜜桃色进度" />
          <Progress percent={percent} color="#8ac68a" ariaLabel="草绿色进度" />
          <Progress percent={percent} color="#b77dee" ariaLabel="紫色进度" />
        </>,
      )}
      {label('海浪三档尺寸，0% / 100% 自动静止')}
      {box(
        { display: 'grid', gap: 14, width: '100%', maxWidth: 720 },
        <>
          <Progress percent={percent} wave animated={animated} size="small" ariaLabel="小号海浪进度" />
          <Progress percent={percent} wave animated={animated} ariaLabel="海浪进度" />
          <Progress
            percent={percent}
            wave
            animated={animated}
            size="large"
            color="#82d5bb"
            ariaLabel="大号海浪进度"
          />
        </>,
      )}
    </>
  );
}
