import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Bookmark, Trash2, Eye, FileDown, ExternalLink, Calendar, CheckCircle, Sliders } from 'lucide-react';
import BuildDetailsWorkspace from '../components/BuildDetailsWorkspace';

export default function MyBuildsPage({ onLoadBuild, setActivePage, user, setAuthRedirectTarget, allComponents = [], isAuthChecking = false }) {
  const [builds, setBuilds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBuildForDetails, setSelectedBuildForDetails] = useState(null);

  useEffect(() => {
    if (isAuthChecking) return; // Wait for initial auth check to complete
    if (!user) {
      if (setAuthRedirectTarget) setAuthRedirectTarget('mybuilds');
      setActivePage('login');
      return;
    }
    fetchBuilds();
  }, [user, isAuthChecking]);

  const fetchBuilds = async () => {
    setLoading(true);
    try {
      const data = await api.getSavedBuilds();
      if (data && data.unauthenticated) {
        if (setAuthRedirectTarget) setAuthRedirectTarget('mybuilds');
        setActivePage('login');
        return;
      }
      setBuilds(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this saved build?")) {
      try {
        await api.deleteSavedBuild(id);
        setBuilds(prev => prev.filter(b => b.id !== id));
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleExport = (build) => {
    api.exportPdf({
      title: build.title,
      purpose: build.purpose,
      total_price: build.total_price,
      components: build.components_detail || []
    });
  };

  if (selectedBuildForDetails) {
    return (
      <BuildDetailsWorkspace
        build={selectedBuildForDetails}
        onBack={() => {
          setSelectedBuildForDetails(null);
          fetchBuilds();
        }}
        setActivePage={setActivePage}
        allComponents={allComponents}
      />
    );
  }

  return (
    <div className="forge-container" style={{ padding: '40px 20px 80px 20px' }}>
      <div style={{ marginBottom: 30 }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#fff', marginBottom: 6 }}>
          My Saved Builds
        </h1>
        <p style={{ color: '#888', fontSize: 14 }}>
          Access your stored rig configurations, reload them into the 3D Studio, or download full spec sheets.
        </p>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#71717a' }}>
          Loading saved builds...
        </div>
      ) : builds.length === 0 ? (
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '20px 0'
        }}>
          <div style={{
            maxWidth: 540,
            width: '100%',
            backgroundColor: '#141416',
            border: '1px solid #27272a',
            borderRadius: 12,
            padding: '40px 32px',
            textAlign: 'center',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)'
          }}>
            <div style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              backgroundColor: 'rgba(215, 25, 32, 0.08)',
              border: '1px solid rgba(215, 25, 32, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px auto'
            }}>
              <Bookmark size={26} color="#D71920" />
            </div>
            <h3 style={{ fontSize: 18, fontWeight: 800, color: '#f4f4f5', marginBottom: 8 }}>
              No saved configurations yet
            </h3>
            <p style={{ color: '#888', fontSize: 13.5, lineHeight: 1.5, marginBottom: 24, maxWidth: 380, margin: '0 auto 24px auto' }}>
              Tailor a gaming rig or workstation in the PC Configurator and save it to revisit, export, or inspect in 3D.
            </p>
            <button
              onClick={() => setActivePage('builder')}
              className="forge-btn-primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 24px',
                fontSize: 13.5,
                fontWeight: 700
              }}
            >
              Start Building
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 20 }}>
          {builds.map((b) => (
            <div
              key={b.id}
              style={{
                backgroundColor: '#191919',
                border: '1px solid #2a2a2a',
                borderRadius: 10,
                padding: 22,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <span style={{
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    color: '#FF3038',
                    backgroundColor: 'rgba(215, 25, 32, 0.1)',
                    padding: '3px 8px',
                    borderRadius: 4
                  }}>
                    {b.purpose}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#666' }}>
                    <Calendar size={12} />
                    {new Date(b.created_at).toLocaleDateString()}
                  </div>
                </div>

                <h3 style={{ fontSize: 18, fontWeight: 800, color: '#fff', marginBottom: 8 }}>
                  {b.title}
                </h3>

                <div style={{ fontSize: 22, fontWeight: 900, color: '#D71920', marginBottom: 14 }}>
                  ₹{Number(b.total_price).toLocaleString('en-IN')}
                </div>

                {/* Components count */}
                <div style={{ fontSize: 12, color: '#888', marginBottom: 18 }}>
                  Installed components: {b.components_detail?.length || 0} items
                </div>
              </div>

              {/* Actions */}
              <div style={{
                display: 'flex',
                gap: 8,
                paddingTop: 16,
                borderTop: '1px solid #282828'
              }}>
                <button
                  onClick={() => setSelectedBuildForDetails(b)}
                  className="forge-btn-primary"
                  style={{ flex: 1, justifyContent: 'center', padding: '8px 12px', fontSize: 12 }}
                >
                  <Sliders size={14} /> Inspect & Optimize
                </button>

                <button
                  onClick={() => handleExport(b)}
                  className="forge-btn-secondary"
                  title="Export PDF"
                  style={{ padding: '8px 12px' }}
                >
                  <FileDown size={14} />
                </button>

                <button
                  onClick={() => handleDelete(b.id)}
                  className="forge-btn-secondary"
                  title="Delete build"
                  style={{ padding: '8px 12px', color: '#ef4444' }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
