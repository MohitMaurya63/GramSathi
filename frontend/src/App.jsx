import React from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import AppRoutes from './routes/AppRoutes';
import { Toaster } from 'react-hot-toast';
import { SocketProvider } from './context/SocketContext';
import SocketListener from './components/common/SocketListener';
import FCMInitializer from './components/common/FCMInitializer';
import { ThemeProvider } from './components/ThemeProvider';
import InstallPWA from './components/common/InstallPWA';
import { PWAProvider } from './context/PWAContext';
import { LocationProvider } from './context/LocationContext';
import ErrorBoundary from './components/common/ErrorBoundary';

const App = () => {
  return (
    <ThemeProvider defaultTheme="system" storageKey="gramsathi-ui-theme">
      <PWAProvider>
        <LocationProvider>
          <Router>
            <SocketProvider>
              <SocketListener />
              <FCMInitializer />
              <Toaster position="top-right" />
              <InstallPWA />
              <ErrorBoundary>
                <AppRoutes />
              </ErrorBoundary>
            </SocketProvider>
          </Router>
        </LocationProvider>
      </PWAProvider>
    </ThemeProvider>
  );
};

export default App;
