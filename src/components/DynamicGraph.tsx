'use client';
import dynamic from 'next/dynamic';

const DependencyGraph = dynamic(() => import('./DependencyGraph'), {
  ssr: false, // Important: canvas/window is not available on server
});

export default DependencyGraph;
