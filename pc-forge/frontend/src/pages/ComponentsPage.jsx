import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Search, Filter, Plus, Check, Info } from 'lucide-react';

// Returns up to 3 key spec lines for each category to show on the card.
function getCardSpecs(item) {
  const s = item.specs || {};
  const na = 'N/A';
  switch (item.category) {
    case 'cpu':
      return [
        { label: 'Cores / Threads', value: s.cores || na },
        { label: 'Boost Clock', value: s.boost_clock || na },
        { label: 'Socket', value: item.socket || na },
      ];
    case 'gpu':
      return [
        { label: 'VRAM', value: s.vram || na },
        { label: 'CUDA Cores', value: s.cuda_cores ? String(s.cuda_cores) : na },
        { label: 'TDP', value: item.wattage ? `${item.wattage}W` : na },
      ];
    case 'ram':
      return [
        { label: 'Capacity', value: s.capacity || na },
        { label: 'DDR Type', value: item.ram_type || na },
        { label: 'Frequency', value: s.speed || na },
      ];
    case 'motherboard':
      return [
        { label: 'Chipset', value: s.chipset || na },
        { label: 'Socket', value: item.socket || na },
        { label: 'Form Factor', value: item.form_factor || na },
      ];
    case 'ssd':
      return [
        { label: 'Read Speed', value: s.read_speed || na },
        { label: 'Write Speed', value: s.write_speed || na },
        { label: 'Interface', value: item.storage_interface || na },
      ];
    case 'psu':
      return [
        { label: 'Wattage', value: item.wattage ? `${item.wattage}W` : na },
        { label: 'Efficiency', value: s.efficiency || na },
        { label: 'Modular', value: s.modular || na },
      ];
    case 'cabinet':
      return [
        { label: 'Form Factor', value: item.form_factor || na },
        { label: 'Max GPU Length', value: item.max_gpu_length_mm ? `${item.max_gpu_length_mm}mm` : na },
        { label: 'Fan Support', value: s.fan_support || na },
      ];
    case 'cooler':
      return [
        { label: 'Type', value: s.type || na },
        { label: 'Sockets', value: item.socket || na },
        { label: 'TDP Rating', value: s.tdp_rating || na },
      ];
    default:
      return Object.entries(s).slice(0, 3).map(([k, v]) => ({ label: k.replace(/_/g, ' '), value: String(v) }));
  }
}

export default function ComponentsPage({ onSelectComponent, selectedComponentIds = [] }) {
  const [components, setComponents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCat, setSelectedCat] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedDetail, setSelectedDetail] = useState(null);

  useEffect(() => {
    fetchInitial();
  }, []);

  const fetchInitial = async () => {
    setLoading(true);
    try {
      const [cats, comps] = await Promise.all([
        api.getCategories(),
        api.getComponents()
      ]);
      setCategories(cats);
      setComponents(comps);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilter = async (catId) => {
    setSelectedCat(catId);
    setLoading(true);
    try {
      const params = {};
      if (catId) params.category = catId;
      if (searchQuery) params.search = searchQuery;
      const comps = await api.getComponents(params);
      setComponents(comps);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const params = {};
      if (selectedCat) params.category = selectedCat;
      if (searchQuery) params.search = searchQuery;
      const comps = await api.getComponents(params);
      setComponents(comps);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="forge-container" style={{ padding: '40px 20px 80px 20px' }}>
      {/* Header */}
      <div style={{ marginBottom: 30 }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#fff', marginBottom: 6 }}>
          Hardware Component Catalogue
        </h1>
        <p style={{ color: '#888', fontSize: 14 }}>
          Explore genuine PC parts, desktop systems, and accessories with detailed specifications.
        </p>
      </div>

      {/* Search and Category Filter Bar */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 14,
        marginBottom: 25,
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        {/* Search Input */}
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: 10, flex: '1 1 320px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: '#191919',
            border: '1px solid #333',
            borderRadius: 6,
            padding: '0 14px',
            width: '100%'
          }}>
            <Search size={16} color="#888" />
            <input
              type="text"
              placeholder="Search components by name or model..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: '#fff',
                padding: '10px 10px',
                fontSize: 14,
                width: '100%'
              }}
            />
          </div>
          <button type="submit" className="forge-btn-primary" style={{ padding: '0 18px' }}>
            Search
          </button>
        </form>

        {/* Clear Filter button if active */}
        {selectedCat && (
          <button
            onClick={() => handleFilter('')}
            style={{
              background: '#222',
              color: '#D71920',
              border: '1px solid #333',
              padding: '8px 14px',
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 600
            }}
          >
            Clear Filter: {categories.find(c => c.id === selectedCat)?.name}
          </button>
        )}
      </div>

      {/* Category Pills */}
      <div style={{
        display: 'flex',
        gap: 8,
        overflowX: 'auto',
        paddingBottom: 15,
        marginBottom: 30
      }}>
        <button
          onClick={() => handleFilter('')}
          style={{
            whiteSpace: 'nowrap',
            padding: '8px 16px',
            borderRadius: 20,
            fontSize: 13,
            fontWeight: 600,
            backgroundColor: selectedCat === '' ? '#D71920' : '#191919',
            color: selectedCat === '' ? '#fff' : '#888',
            border: selectedCat === '' ? '1px solid #D71920' : '1px solid #2a2a2a'
          }}
        >
          All Items
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => handleFilter(c.id)}
            style={{
              whiteSpace: 'nowrap',
              padding: '8px 16px',
              borderRadius: 20,
              fontSize: 13,
              fontWeight: 600,
              backgroundColor: selectedCat === c.id ? '#D71920' : '#191919',
              color: selectedCat === c.id ? '#fff' : '#a8a8a8',
              border: selectedCat === c.id ? '1px solid #D71920' : '1px solid #2a2a2a'
            }}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* Grid of Components */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#888' }}>
          Loading hardware components...
        </div>
      ) : components.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#888' }}>
          No components match your search. Try adjusting your query or filter.
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
          gap: 20
        }}>
          {components.map((item) => {
            const isAdded = selectedComponentIds.includes(item.id);
            return (
              <div
                key={item.id}
                style={{
                  backgroundColor: '#191919',
                  border: isAdded ? '1px solid #D71920' : '1px solid #2a2a2a',
                  borderRadius: 10,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  transition: 'border-color 0.2s ease'
                }}
              >
                {/* Image */}
                <div style={{
                  height: 170,
                  backgroundColor: '#141416',
                  position: 'relative',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        if (e.currentTarget.nextSibling) {
                          e.currentTarget.nextSibling.style.display = 'flex';
                        }
                      }}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        opacity: 0.85
                      }}
                    />
                  ) : null}
                  <div
                    style={{
                      display: item.image ? 'none' : 'flex',
                      width: '100%',
                      height: '100%',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: '#161618',
                      color: '#444'
                    }}
                  >
                    <Filter size={32} />
                  </div>
                  <div style={{
                    position: 'absolute',
                    top: 10,
                    left: 10,
                    backgroundColor: 'rgba(0,0,0,0.7)',
                    padding: '3px 8px',
                    borderRadius: 4,
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#FF3038',
                    textTransform: 'uppercase',
                    border: '1px solid rgba(215, 25, 32, 0.4)'
                  }}>
                    {item.category_display || item.category}
                  </div>
                </div>

                {/* Content */}
                <div style={{ padding: 18, display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                  <div style={{ fontSize: 12, color: '#888', fontWeight: 600, marginBottom: 4 }}>
                    {item.brand}
                  </div>
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginBottom: 12, lineHeight: 1.4 }}>
                    {item.name}
                  </h3>

                  {/* Spec bullets — category-specific */}
                  <div style={{ marginBottom: 16, flexGrow: 1 }}>
                    {getCardSpecs(item).map(({ label, value }) => (
                      <div key={label} style={{ fontSize: 12, color: '#a8a8a8', marginBottom: 3 }}>
                        <span style={{ color: '#666' }}>{label}:</span> {value}
                      </div>
                    ))}
                  </div>

                  {/* Price and Action */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: 14,
                    borderTop: '1px solid #282828'
                  }}>
                    <div>
                      <span style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>
                        ₹{Number(item.price).toLocaleString('en-IN')}
                      </span>
                    </div>

                    {onSelectComponent && (
                      <button
                        onClick={() => onSelectComponent(item)}
                        style={{
                          backgroundColor: isAdded ? '#222' : '#D71920',
                          color: isAdded ? '#4ade80' : '#fff',
                          border: isAdded ? '1px solid #4ade80' : 'none',
                          padding: '7px 12px',
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6
                        }}
                      >
                        {isAdded ? <Check size={14} /> : <Plus size={14} />}
                        {isAdded ? 'Added' : 'Select'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
