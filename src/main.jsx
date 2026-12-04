import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import ErrorBoundary from './ErrorBoundary.jsx';
import './index.css';

// Đường link TRÌNH CHIẾU màn hình LED: /trinh-chieu (vercel.json chuyển về index.html).
// Trang chính "/" giữ nguyên để nhập / xem lịch như bình thường.
const isTv = /^\/trinh-chieu\/?$/i.test(window.location.pathname);
const TvDisplay = lazy(() => import('./components/TvDisplay.jsx'));

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      {isTv ? (
        <Suspense fallback={null}><TvDisplay /></Suspense>
      ) : (
        <App />
      )}
    </ErrorBoundary>
  </React.StrictMode>
);

// PWA: đăng ký service worker (cài lên màn hình + xem offline)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => { /* bỏ qua nếu không hỗ trợ */ });
  });
}
