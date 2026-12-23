'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import ForceGraph2D, { ForceGraphMethods } from 'react-force-graph-2d';

type Node = { id: string; label: string; x?: number; y?: number };
type Link = { source: string | Node; target: string | Node; explanation: string; score?: number };
type GraphData = { nodes: Node[]; links: Link[] };

export default function DependencyGraph({ data }: { data: GraphData | null }) {
  const graphRef = useRef<ForceGraphMethods>();
  const [hoveredLink, setHoveredLink] = useState<Link | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });

  useEffect(() => {
    // Update dimensions on mount and resize
    const updateDimensions = () => {
      if (typeof window !== 'undefined') {
        const parent = document.getElementById('graph-container');
        if (parent) {
          setDimensions({
            width: parent.clientWidth,
            height: parent.clientHeight,
          });
        }
      }
    };
    
    // Slight delay to allow DOM to render
    setTimeout(updateDimensions, 100);
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, [data]);

  const handleLinkHover = useCallback((link: Link | null) => {
    setHoveredLink(link);
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  if (!data || !data.nodes || !data.links) return null;

  // Configure physics engine to spread nodes apart
  useEffect(() => {
    if (graphRef.current) {
      // Increase repulsion force significantly
      graphRef.current.d3Force('charge')?.strength(-800);
      // Increase default link distance
      graphRef.current.d3Force('link')?.distance(200);
      // Re-heat the simulation to apply forces immediately
      graphRef.current.d3ReheatSimulation();
    }
  }, [data]);

  return (
    <div id="graph-container" className="relative w-full h-full bg-slate-900 rounded-xl overflow-hidden border border-slate-800 shadow-2xl">
      <ForceGraph2D
        ref={graphRef}
        width={dimensions.width}
        height={dimensions.height}
        graphData={data}
        // Custom node rendering to draw text on the bubbles
        nodeCanvasObject={(node: any, ctx: any, globalScale: number) => {
          const label = node.label || node.id;
          const layer = node.layer || 3; // Default to layer 3 if missing
          
          // Size based on layer (1 is biggest, 3 is smallest)
          const fontSize = layer === 1 ? 22 : layer === 2 ? 16 : 12;
          ctx.font = `${layer === 1 ? '700' : '600'} ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`;
          const textWidth = ctx.measureText(label).width;
          
          const paddingX = layer === 1 ? 16 : layer === 2 ? 12 : 8;
          const paddingY = layer === 1 ? 12 : layer === 2 ? 8 : 6;
          const w = textWidth + paddingX * 2;
          const h = fontSize + paddingY * 2;
          
          // Colors based on layer for visual hierarchy
          const fillColor = layer === 1 ? '#2563eb' : layer === 2 ? '#3b82f6' : '#60a5fa'; // blue-600, blue-500, blue-400
          const strokeColor = layer === 1 ? '#bfdbfe' : layer === 2 ? '#93c5fd' : '#bfdbfe';
          
          // Draw pill (bubble)
          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(node.x - w/2, node.y - h/2, w, h, h/2);
          } else {
            // Fallback for older browsers
            ctx.rect(node.x - w/2, node.y - h/2, w, h);
          }
          ctx.fillStyle = fillColor;
          ctx.fill();
          
          // Stroke for elegance
          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = layer === 1 ? 2.5 : 1.5;
          ctx.stroke();

          // Draw text
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(label, node.x, node.y);
        }}
        // Link styling: thickness depends on the score (1 to 10)
        linkColor={(link: any) => hoveredLink === link ? '#93c5fd' : 'rgba(147, 197, 253, 0.3)'}
        linkWidth={(link: any) => {
          const baseWidth = link.score ? Math.max(1, (link.score / 2)) : 2;
          return hoveredLink === link ? baseWidth + 2 : baseWidth;
        }}
        onLinkHover={handleLinkHover}
        backgroundColor="#0f172a" // Tailwind slate-900
        d3VelocityDecay={0.15}
      />
      
      {/* Tooltip for Link Explanation */}
      {hoveredLink && (
        <div 
          className="fixed z-50 p-5 bg-slate-800/95 backdrop-blur-md text-white text-sm rounded-xl shadow-2xl border border-slate-700 max-w-sm pointer-events-none transition-opacity duration-200"
          style={{
            top: mousePos.y - 140, // Adjust offset to not block cursor
            left: mousePos.x + 20,
          }}
        >
          <div className="font-semibold text-blue-400 mb-3 flex items-center justify-between gap-3">
            <span className="truncate max-w-[120px]" title={typeof hoveredLink.source === 'object' ? hoveredLink.source.id : String(hoveredLink.source)}>
              {(typeof hoveredLink.source === 'object' ? hoveredLink.source.label : hoveredLink.source)}
            </span>
            <span className="text-slate-500 shrink-0">↔</span> 
            <span className="truncate max-w-[120px]" title={typeof hoveredLink.target === 'object' ? hoveredLink.target.id : String(hoveredLink.target)}>
              {(typeof hoveredLink.target === 'object' ? hoveredLink.target.label : hoveredLink.target)}
            </span>
          </div>
          
          <p className="text-slate-300 leading-relaxed mb-3">
            {hoveredLink.explanation}
          </p>

          {hoveredLink.score && (
            <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900/50 border border-slate-700/50">
              <span className="text-slate-400 text-xs">Score d'interdépendance:</span>
              <span className="font-bold text-blue-400">{hoveredLink.score}/10</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
