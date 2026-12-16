// Whether to offer "Scan QR": checked once with the browser's real objects.
import { useEffect, useState } from 'react';
import { canScanQr } from '../../imports/lib/scanner-support';

export const useCanScan = () => {
  const [canScan, setCanScan] = useState(false);
  useEffect(() => {
    let alive = true;
    canScanQr({
      isSecureContext: window.isSecureContext,
      getUserMedia: navigator.mediaDevices?.getUserMedia,
      BarcodeDetector: window.BarcodeDetector,
    }).then((result) => {
      if (alive) setCanScan(result);
    });
    return () => {
      alive = false;
    };
  }, []);
  return canScan;
};
