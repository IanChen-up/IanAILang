import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { useTheme } from '../hooks/useTheme';

export const Mermaid: React.FC<{ chart: string }> = ({ chart }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { isDark } = useTheme();
  const [svg, setSvg] = useState('');

  useEffect(() => {
    mermaid.initialize({
      startOnLoad: false,
      theme: isDark ? 'dark' : 'default',
      securityLevel: 'loose',
      fontFamily: 'inherit',
    });

    const renderChart = async () => {
      try {
        if (!chart) return;
        const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
        const { svg: svgCode } = await mermaid.render(id, chart);
        setSvg(svgCode);
      } catch (error) {
        console.error('Mermaid rendering failed', error);
        setSvg(`<div class="text-red-500 text-sm">渲染思维导图失败，请检查数据格式。</div><pre class="text-xs text-zinc-500 mt-2">${chart}</pre>`);
      }
    };

    renderChart();
  }, [chart, isDark]);

  return (
    <div 
      className="mermaid-container w-full overflow-x-auto flex justify-center py-4"
      ref={containerRef} 
      dangerouslySetInnerHTML={{ __html: svg }} 
    />
  );
};
