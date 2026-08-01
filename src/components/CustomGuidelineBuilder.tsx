import React, { useState } from 'react';
import { Plus, Trash2, Save, X } from 'lucide-react';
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

const CustomGuidelineBuilder: React.FC<CustomGuidelineBuilderProps> = ({ onSave, onCancel }) => {
  const [name, setName] = useState('My Custom Journal');
  const [items, setItems] = useState<CustomChecklistItem[]>([
    { id: 'c1', label: 'Abstract under 200 words', category: 'Formatting', autoVerifiable: true },
    { id: 'c2', label: 'Must include Graphical Abstract', category: 'Assets', autoVerifiable: false }
  ]);

  const [newItem, setNewItem] = useState({ label: '', category: 'Formatting', autoVerifiable: true });

  const handleAddItem = () => {
    if (!newItem.label.trim()) return;
    const nextId = `c${Math.random().toString(36).substr(2, 9)}`;
    setItems([...items, { ...newItem, id: nextId }]);
    setNewItem({ label: '', category: 'Formatting', autoVerifiable: true });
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
      <div className="builder-header">
        <h2>Custom Guideline Builder</h2>
        <div className="flex-center" style={{ gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={onCancel}><X size={16} /> Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}><Save size={16} /> Save & Apply</button>
        </div>
      </div>

      <div className="builder-card glass-panel mb-4">
        <label className="form-label">Journal or Preset Name</label>
        <input 
          type="text" 
          className="form-input" 
          value={name} 
          onChange={(e) => setName(e.target.value)} 
          placeholder="e.g., PLOS One, My Lab Rules"
        />
      </div>

      <div className="builder-card glass-panel">
        <h3 className="mb-4">Checklist Requirements</h3>
        
        <div className="current-items mb-4">
          {items.map(item => (
            <div key={item.id} className="requirement-row">
              <div className="flex-1">
                <span className="font-medium">{item.label}</span>
                <div className="flex-center mt-1" style={{ gap: '0.5rem' }}>
                  <span className="tag">{item.category}</span>
                  {item.autoVerifiable && <span className="tag auto-tag">AI Verified</span>}
                </div>
              </div>
              <button className="btn icon-only text-error" onClick={() => handleRemoveItem(item.id)}>
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          {items.length === 0 && <div className="text-muted text-center py-4">No requirements added yet.</div>}
        </div>

        <div className="add-item-form">
          <h4 className="mb-2">Add New Requirement</h4>
          <div className="form-group mb-2">
            <input 
              type="text" 
              className="form-input" 
              placeholder="e.g., References must use APA format" 
              value={newItem.label}
              onChange={e => setNewItem({...newItem, label: e.target.value})}
            />
          </div>
          <div className="form-row flex-center mb-3" style={{ gap: '1rem' }}>
            <select 
              className="form-input flex-1"
              value={newItem.category}
              onChange={e => setNewItem({...newItem, category: e.target.value})}
            >
              <option value="Formatting">Formatting</option>
              <option value="Required Sections">Required Sections</option>
              <option value="References">References</option>
              <option value="Assets">Assets</option>
              <option value="Metadata">Metadata</option>
            </select>
            <label className="flex-center" style={{ gap: '0.5rem', cursor: 'pointer' }}>
              <input 
                type="checkbox" 
                checked={newItem.autoVerifiable}
                onChange={e => setNewItem({...newItem, autoVerifiable: e.target.checked})}
              />
              <span>AI Verifiable</span>
            </label>
          </div>
          <p className="text-sm text-muted mb-3" style={{ fontSize: '0.8rem' }}>
            <strong>Tip:</strong> Write objective, searchable rules (e.g., "Check for Conflicts of Interest section") rather than subjective ones (e.g., "Ensure good academic tone") to maximize the local AI's accuracy.
          </p>
          <button className="btn btn-secondary w-full" onClick={handleAddItem}>
            <Plus size={16} /> Add Requirement
          </button>
        </div>
      </div>
    </div>
  );
};

export default CustomGuidelineBuilder;
