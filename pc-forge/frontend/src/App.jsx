import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import BuilderPage from './pages/BuilderPage';
import ComponentsPage from './pages/ComponentsPage';
import Studio3D from './pages/Studio3D';
import AnalysisPage from './pages/AnalysisPage';
import MyBuildsPage from './pages/MyBuildsPage';
import AuthPage from './pages/AuthPage';
import ProfilePage from './pages/ProfilePage';
import { api } from './services/api';

function App() {
  const [activePage, setActivePage] = useState(() => {
    return localStorage.getItem('forge_active_page') || 'home';
  });
  const [user, setUser] = useState(() => {
    const cached = localStorage.getItem('forge_user');
    try {
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [authRedirectTarget, setAuthRedirectTarget] = useState(null);
  const [allComponents, setAllComponents] = useState([]);
  const [builderPreset, setBuilderPreset] = useState(null);

  // Sync active page into localStorage so refresh keeps user on same page
  const handlePageChange = (newPage) => {
    setActivePage(newPage);
    localStorage.setItem('forge_active_page', newPage);
  };

  // Sync user changes to localStorage
  const handleUserChange = (newUser) => {
    setUser(newUser);
    if (newUser) {
      localStorage.setItem('forge_user', JSON.stringify(newUser));
    } else {
      localStorage.removeItem('forge_user');
      localStorage.removeItem('forge_auth_token');
    }
  };

  // Selected components map: { cpu: {...}, gpu: {...}, ram: {...}, ... }
  const [selectedComponents, setSelectedComponents] = useState({});

  useEffect(() => {
    // Load initial components catalogue for instant responsive 3D swaps
    api.getComponents().then(data => {
      setAllComponents(data);
      // Populate 3D Studio model preview with components
      if (data && data.length > 0) {
        const defaultRig = {};
        const categoriesNeeded = ['cpu', 'motherboard', 'ram', 'gpu', 'ssd', 'psu', 'cabinet', 'cooler'];
        categoriesNeeded.forEach(cat => {
          const items = data.filter(c => c.category === cat).sort((a,b) => Number(a.price) - Number(b.price));
          if (items[0]) defaultRig[cat] = items[0];
        });
        setSelectedComponents(defaultRig);
      }
    }).catch(console.error);

    // Verify existing login session with backend on startup
    api.getUserProfile()
      .then(data => {
        if (data && data.user) {
          handleUserChange(data.user);
        } else {
          handleUserChange(null);
        }
      })
      .catch(() => {
        // If network error, preserve cached user if token exists
        if (!localStorage.getItem('forge_auth_token')) {
          handleUserChange(null);
        }
      })
      .finally(() => {
        setIsAuthChecking(false);
      });
  }, []);

  const handleSelectComponent = (comp) => {
    setSelectedComponents(prev => ({
      ...prev,
      [comp.category]: comp
    }));
  };

  const handleLoadBuild = (savedBuild) => {
    const loaded = {};
    (savedBuild.components_detail || []).forEach(c => {
      loaded[c.category] = c;
    });
    setSelectedComponents(loaded);
  };

  const handleExportPdf = () => {
    const list = Object.values(selectedComponents).filter(Boolean);
    const total = list.reduce((a, b) => a + Number(b.price || 0), 0);
    api.exportPdf({
      title: 'PC FORGE Custom Rig',
      purpose: 'Gaming & Workstation',
      total_price: total,
      components: list
    });
  };

  const selectedIds = Object.values(selectedComponents).filter(Boolean).map(c => c.id);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#101010', display: 'flex', flexDirection: 'column' }}>
      <Navbar 
        activePage={activePage} 
        setActivePage={handlePageChange} 
        user={user} 
        setUser={handleUserChange} 
        setAuthRedirectTarget={setAuthRedirectTarget}
      />

      <main style={{ flexGrow: 1 }}>
        {activePage === 'home' && (
          <Home 
            setActivePage={handlePageChange} 
            setBuilderPreset={setBuilderPreset} 
            user={user}
            setAuthRedirectTarget={setAuthRedirectTarget}
          />
        )}

        {activePage === 'builder' && (
          <BuilderPage 
            selectedComponents={selectedComponents}
            setSelectedComponents={setSelectedComponents}
            setActivePage={handlePageChange}
            builderPreset={builderPreset}
            user={user}
            isAuthChecking={isAuthChecking}
          />
        )}

        {activePage === 'components' && (
          <ComponentsPage 
            onSelectComponent={handleSelectComponent}
            selectedComponentIds={selectedIds}
          />
        )}

        {activePage === 'studio' && (
          <Studio3D 
            selectedComponents={selectedComponents}
            onSelectComponent={handleSelectComponent}
            allComponents={allComponents}
            onExportPdf={handleExportPdf}
          />
        )}

        {activePage === 'analysis' && (
          <AnalysisPage 
            selectedComponents={selectedComponents}
          />
        )}

        {activePage === 'mybuilds' && (
          <MyBuildsPage 
            onLoadBuild={handleLoadBuild}
            setActivePage={handlePageChange}
            user={user}
            setAuthRedirectTarget={setAuthRedirectTarget}
            allComponents={allComponents}
            isAuthChecking={isAuthChecking}
          />
        )}

        {activePage === 'profile' && (
          <ProfilePage 
            user={user}
            setUser={handleUserChange}
            setActivePage={handlePageChange}
            isAuthChecking={isAuthChecking}
          />
        )}

        {activePage === 'login' && (
          <AuthPage 
            isRegister={false} 
            setActivePage={handlePageChange} 
            setUser={handleUserChange} 
            authRedirectTarget={authRedirectTarget}
            setAuthRedirectTarget={setAuthRedirectTarget}
          />
        )}

        {activePage === 'register' && (
          <AuthPage 
            isRegister={true} 
            setActivePage={handlePageChange} 
            setUser={handleUserChange} 
            authRedirectTarget={authRedirectTarget}
            setAuthRedirectTarget={setAuthRedirectTarget}
          />
        )}
      </main>
    </div>
  );
}

export default App;
