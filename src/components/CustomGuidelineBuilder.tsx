import React, { useState } from 'react';
import { 
  Plus, 
  Trash2, 
  Save, 
  X, 
  Sliders, 
  CheckCircle2, 
  Sparkles, 
  FileCheck
} from 'lucide-react';
import './CustomGuidelineBuilder.css';

export interface CustomChecklistItem {
  id: string;
  label: string;
  category: string;
  autoVerifiable: boolean;
}

export interface CustomGuideline {
  name: string;
  items: CustomChecklistItem[];
}

interface CustomGuidelineBuilderProps {
  onSave: (guideline: CustomGuideline) => void;
  onCancel: () => void;
}

const TEMPLATE_SUGGESTIONS = [
  { label: 'Abstract under 150 words', category: 'Formatting' },
  { label: 'Mandatory Graphical Abstract declaration', category: 'Assets' },
  { label: 'Conflict of Interest section required', category: 'Compliance' },
  { label: 'Double-blind anonymized author headers', category: 'Integrity' },
  { label: 'High-resolution TIFF/EPS figure declarations (>300 DPI)', category: 'Assets' }
];

const CustomGuidelineBuilder: React.FC<CustomGuidelineBuilderProps> = ({ onSave, onCancel }) => {
  const [name, setName] = useState('My Custom Editorial Protocol');
  const [items, setItems] = useState<CustomChecklistItem[]>([
    { id: 'c1', label: 'Abstract strictly constrained (< 200 words)', category: 'Formatting', autoVerifiable: true },
    { id: 'c2', label: 'Mandatory Data Availability Statement', category: 'Compliance', autoVerifiable: true },
    { id: 'c3', label: 'Consecutive Figure and Table callouts', category: 'Integrity', autoVerifiable: true }
  ]);

  const [newItem, setNewItem] = useState({ label: '', category: 'Formatting', autoVerifiable: true });

  const handleAddItem = () => {
    if (!newItem.label.trim()) return;
    const nextId = `c_${Date.now().toString(36)}`;
    setItems([...items, { ...newItem, id: nextId }]);
    setNewItem({ label: '', category: 'Formatting', autoVerifiable: true });
  };

  const handleAddTemplate = (tpl: typeof TEMPLATE_SUGGESTIONS[0]) => {
    const nextId = `c_${Date.now().toString(36)}_${Math.random().toString(36).substr(2, 4)}`;
    setItems([...items, { id: nextId, label: tpl.label, category: tpl.category, autoVerifiable: true }]);
  };

  const handleRemoveItem = (id: string) => {
    setItems(items.filter(i => i.id !== id));
  };

  const handleSave = () => {
    if (!name.trim() || items.length === 0) return;
    const guideline: CustomGuideline = { name, items };
    localStorage.setItem('reassist_custom_guideline', JSON.stringify(guideline));
    onSave(guideline);
  };

  return (
    <div className="custom-builder-container">
      {/* Header */}
      <div className="builder-header flex-between glass-panel">
        <div className="flex-center" style={{ gap: '0.85rem' }}>
          <div className="builder-header-icon">
            <Sliders size={22} className="text-cyan" />
          </div>
          <div>
            <h2 className="builder-title">Custom Guideline & Editorial Policy Builder</h2>
            <p className="builder-sub text-muted text-xs">
              Define custom desk-reject rules, formatting constraints, and required compliance declarations.
            </p>
          </div>
        </div>
        <div className="flex-center" style={{ gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={onCancel}>
            <X size={16} /> Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSave} disabled={items.length === 0}>
            <Save size={16} /> Save & Calibrate Pipeline
          </button>
        </div>
      </div>

      {/* Preset Name Input */}
      <div className="builder-card glass-panel mb-4">
        <label className="form-label">Guideline or Journal Protocol Name</label>
        <input 
          type="text" 
          className="form-input" 
          value={name} 
          onChange={(e) => setName(e.target.value)} 
          placeholder="e.g., PLOS ONE, Lab Pre-Submission Standard, BioMed Central"
        />
      </div>

      {/* Suggested Quick Templates */}
      <div className="quick-templates-box glass-panel mb-4">
        <div className="flex-center mb-2" style={{ justifyContent: 'flex-start', gap: '0.4rem' }}>
          <Sparkles size={14} className="text-cyan" />
          <span className="text-xs font-bold text-secondary uppercase">Quick-Add Policy Rules</span>
        </div>
        <div className="templates-pills-list">
          {TEMPLATE_SUGGESTIONS.map((tpl, idx) => (
            <button 
              key={idx} 
              className="template-pill-btn" 
              onClick={() => handleAddTemplate(tpl)}
            >
              <Plus size={12} />
              <span>{tpl.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Rules List */}
      <div className="builder-card glass-panel">
        <div className="flex-between mb-3">
          <h3 className="section-subtitle">Active Check Policy Rules ({items.length})</h3>
          <span className="text-xs text-muted">All rules will be evaluated by ReAssist AST engines & AI</span>
        </div>
        
        <div className="current-items-list mb-4">
          {items.map(item => (
            <div key={item.id} className="requirement-row flex-between">
              <div className="item-left-group">
                <FileCheck size={16} className="text-cyan" />
                <span className="rule-text font-medium">{item.label}</span>
                <span className="rule-category-badge">{item.category}</span>
                {item.autoVerifiable && (
                  <span className="rule-ai-badge">
                    <CheckCircle2 size={11} /> AST / AI
                  </span>
                )}
              </div>
              <button 
                className="btn-icon delete-rule-btn" 
                onClick={() => handleRemoveItem(item.id)}
                title="Remove Rule"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
          {items.length === 0 && (
            <div className="text-muted text-center py-4">
              No rules added. Add your custom requirements below.
            </div>
          )}
        </div>

        {/* Add Rule Form */}
        <div className="add-item-form">
          <h4 className="add-form-title mb-2">Create Custom Rule</h4>
          <div className="add-form-row">
            <input 
              type="text" 
              className="form-input flex-1" 
              placeholder="e.g., Introduction must cite at least 3 empirical primary sources" 
              value={newItem.label}
              onChange={e => setNewItem({...newItem, label: e.target.value})}
              onKeyDown={e => { if (e.key === 'Enter') handleAddItem(); }}
            />
            <select 
              className="form-select"
              value={newItem.category}
              onChange={e => setNewItem({...newItem, category: e.target.value})}
            >
              <option value="Formatting">Formatting</option>
              <option value="Compliance">Compliance</option>
              <option value="Assets">Assets</option>
              <option value="Integrity">Integrity</option>
            </select>
            <button 
              className="btn btn-primary" 
              onClick={handleAddItem}
              disabled={!newItem.label.trim()}
            >
              <Plus size={16} /> Add Rule
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomGuidelineBuilder;
