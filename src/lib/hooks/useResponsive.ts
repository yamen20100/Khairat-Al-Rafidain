import { useState, useEffect } from 'react';

export interface ResponsiveInfo {
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isLandscape: boolean;
  isPortrait: boolean;
  isTouch: boolean;
  width: number;
  height: number;
  screenSize: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}

function computeResponsiveInfo(): ResponsiveInfo {
  if (typeof window === 'undefined') {
    return {
      isMobile: false,
      isTablet: false,
      isDesktop: true,
      isLandscape: true,
      isPortrait: false,
      isTouch: false,
      width: 1200,
      height: 800,
      screenSize: 'lg',
    };
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const isLandscape = width > height;
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

  let screenSize: ResponsiveInfo['screenSize'] = 'xs';
  if (width >= 1536) screenSize = '2xl';
  else if (width >= 1280) screenSize = 'xl';
  else if (width >= 1024) screenSize = 'lg';
  else if (width >= 768) screenSize = 'md';
  else if (width >= 640) screenSize = 'sm';

  return {
    isMobile: width < 768,
    isTablet: width >= 768 && width < 1024,
    isDesktop: width >= 1024,
    isLandscape,
    isPortrait: !isLandscape,
    isTouch,
    width,
    height,
    screenSize,
  };
}

export function useResponsive(): ResponsiveInfo {
  const [responsiveInfo, setResponsiveInfo] = useState<ResponsiveInfo>(computeResponsiveInfo);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleResize = () => {
      setResponsiveInfo(computeResponsiveInfo());
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  return responsiveInfo;
}

export default useResponsive;
