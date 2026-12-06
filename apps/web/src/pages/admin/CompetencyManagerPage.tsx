import React, { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Plus, Trash2, AlertCircle, RefreshCw } from 'lucide-react';

export function CompetencyManagerPage() {
  const [activeTab, setActiveTab] = useState<'roles' | 'skills' | 'domains'>('roles');
  const [roles, setRoles] = useState<any[]>([]);
  const [skills, setSkills] = useState<any[]>([]);
  const [domains, setDomains] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // New Role Modal
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [roleTitle, setRoleTitle] = useState('');
  const [roleCode, setRoleCode] = useState('');
  const [roleDescription, setRoleDescription] = useState('');
  const [roleDemand, setRoleDemand] = useState('High');
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSavingRole, setIsSavingRole] = useState(false);
  const [confirmDeleteRoleId, setConfirmDeleteRoleId] = useState<string | null>(null);

  const loadCompetencyData = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoading(true);
      setLoadError(null);
    }
    try {
      const [r, s, d] = await Promise.all([
        apiClient<any[]>('/competency/roles'),
        apiClient<any[]>('/competency/skills'),
        apiClient<any[]>('/competency/domains')
      ]);
      setRoles(r || []);
      setSkills(s || []);
      setDomains(d || []);
    } catch (err: any) {
      setLoadError(err.message || 'Failed to load competency framework.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadCompetencyData(false));
  }, [loadCompetencyData]);

  const toggleSkillSelection = (skillId: string) => {
    setSelectedSkillIds((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId]
    );
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (roleTitle.trim().length < 2 || roleCode.trim().length < 2) {
      setFormError('Role title and unique code are required (at least 2 characters).');
      return;
    }
    if (roleDescription.trim().length < 5) {
      setFormError('Please provide a brief description (at least 5 characters).');
      return;
    }
    if (selectedSkillIds.length === 0) {
      setFormError('Select at least one required skill for this career role.');
      return;
    }

    setIsSavingRole(true);
    try {
      await apiClient('/competency/roles', {
        method: 'POST',
        body: JSON.stringify({
          code: roleCode.trim(),
          title: roleTitle.trim(),
          description: roleDescription.trim(),
          industryDemand: roleDemand,
          skills: selectedSkillIds.map((skillId) => ({
            skillId,
            requiredProficiency: 3,
            priority: 'must_have',
            weight: 1.0
          }))
        })
      });

      setIsRoleModalOpen(false);
      setRoleTitle('');
      setRoleCode('');
      setRoleDescription('');
      setSelectedSkillIds([]);
      await loadCompetencyData();
    } catch (err: any) {
      setFormError(err.message || 'Failed to create role.');
    } finally {
      setIsSavingRole(false);
    }
  };

  const handleDeleteRole = async (id: string) => {
    setActionError(null);
    try {
      await apiClient(`/competency/roles/${id}`, { method: 'DELETE' });
      setConfirmDeleteRoleId(null);
      await loadCompetencyData();
    } catch (err: any) {
      setActionError(err.message || 'Failed to delete role.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#C2410C]">
            Framework Governance
          </span>
          <h1 className="text-3xl font-serif font-bold text-foreground mt-1">
            Competency Framework Studio
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure domains, skill taxonomies, roles, and 1–5 proficiency thresholds.
          </p>
        </div>

        <Button
          onClick={() => {
            setFormError(null);
            setIsRoleModalOpen(true);
          }}
          className="flex items-center gap-1.5 font-semibold"
        >
          <Plus className="w-4 h-4" />
          Add Career Role
        </Button>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-pulse">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-44 rounded-xl bg-card border border-border" />
          ))}
        </div>
      ) : loadError ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
            <h3 className="font-serif text-lg font-bold text-foreground">Unable to Load Competency Data</h3>
            <p className="text-xs text-muted-foreground">{loadError}</p>
            <Button size="sm" variant="outline" onClick={() => loadCompetencyData(true)}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Tabs */}
          <div className="flex border-b border-border gap-6 text-sm font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('roles')}
              className={`pb-3 ${
                activeTab === 'roles'
                  ? 'text-[#C2410C] border-b-2 border-[#C2410C]'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Career Roles ({roles.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('skills')}
              className={`pb-3 ${
                activeTab === 'skills'
                  ? 'text-[#C2410C] border-b-2 border-[#C2410C]'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Skills ({skills.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('domains')}
              className={`pb-3 ${
                activeTab === 'domains'
                  ? 'text-[#C2410C] border-b-2 border-[#C2410C]'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Domains ({domains.length})
            </button>
          </div>

          {activeTab === 'roles' && (
            roles.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center space-y-3">
                  <h3 className="font-serif text-lg font-bold text-foreground">No Career Roles Configured</h3>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    Create a benchmark career role to map required skills and proficiency weights.
                  </p>
                  <Button
                    size="sm"
                    onClick={() => {
                      setFormError(null);
                      setIsRoleModalOpen(true);
                    }}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1.5" />
                    Add Career Role
                  </Button>
                </CardContent>
              </Card>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {roles.map((role) => (
                <Card key={role.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-base font-serif">{role.title}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{role.industryDemand} Demand</Badge>
                        {confirmDeleteRoleId === role.id ? (
                          <div className="flex items-center gap-1">
                            <Button size="sm" variant="danger" onClick={() => handleDeleteRole(role.id)}>
                              Confirm
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setConfirmDeleteRoleId(null)}>
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Delete ${role.title}`}
                            onClick={() => setConfirmDeleteRoleId(role.id)}
                            className="p-1.5 rounded hover:bg-red-500/10 text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{role.description}</p>
                  </CardHeader>
                  <CardContent>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                      Required Competencies
                    </h4>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {role.skillsRequired?.map((req: any, reqIdx: number) => (
                        <div
                          key={req.id || `${role.id}-${req.skillId || reqIdx}`}
                          className="p-2.5 rounded-lg border border-border bg-secondary/30 flex items-center justify-between text-xs"
                        >
                          <span className="font-medium text-foreground">{req.skill?.name || 'Skill'}</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] text-muted-foreground">
                              Weight: {req.weight}x
                            </span>
                            <Badge variant="neutral">Level {req.requiredProficiency}/5</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            )
          )}

          {activeTab === 'skills' && (
            <div className="bg-card rounded-xl border border-border divide-y divide-border text-xs">
              {skills.map((skill) => (
                <div key={skill.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-sm text-foreground">{skill.name}</div>
                    <div className="text-muted-foreground mt-0.5">
                      Category: {skill.category} • Domain: {skill.domain?.name || 'General'} • Questions: {skill.questionCount ?? 0}
                    </div>
                  </div>
                  <Badge variant="outline">{skill.code}</Badge>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'domains' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {domains.map((dom) => (
                <Card key={dom.id}>
                  <CardHeader>
                    <CardTitle className="text-base font-serif">{dom.name}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">{dom.description}</p>
                  </CardHeader>
                  <CardContent>
                    <Badge variant="outline">{dom.skills?.length || 0} Skills Configured</Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Add Role Modal */}
      <Modal
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
        title="Add New Career Role"
        className="max-w-lg"
      >
        <form onSubmit={handleCreateRole} className="space-y-4 py-2">
          {formError && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <Input
            id="role-title"
            label="Role Title"
            placeholder="e.g. Platform Engineer"
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
          />
          <Input
            id="role-code"
            label="Unique Code"
            placeholder="e.g. platform-eng"
            value={roleCode}
            onChange={(e) => setRoleCode(e.target.value)}
          />
          <div className="space-y-1">
            <label htmlFor="role-desc" className="text-xs font-medium text-foreground/80">
              Role Description
            </label>
            <textarea
              id="role-desc"
              rows={3}
              value={roleDescription}
              onChange={(e) => setRoleDescription(e.target.value)}
              placeholder="Detailed description of primary duties..."
              className="w-full bg-secondary rounded-lg p-2.5 text-xs border border-border focus:ring-1 focus:ring-[#C2410C]"
            />
          </div>
          <div>
            <label htmlFor="role-demand" className="text-xs font-medium text-foreground/80">
              Market Demand
            </label>
            <select
              id="role-demand"
              value={roleDemand}
              onChange={(e) => setRoleDemand(e.target.value)}
              className="w-full bg-secondary rounded-lg p-2 text-xs border border-border focus:ring-1 focus:ring-[#C2410C]"
            >
              <option value="Moderate">Moderate Demand</option>
              <option value="High">High Demand</option>
              <option value="Very High">Very High Demand</option>
              <option value="Critical">Critical Demand</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground/80">
              Required Skills ({selectedSkillIds.length} selected)
            </label>
            <div className="max-h-36 overflow-y-auto border border-border rounded-lg p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 bg-secondary/20">
              {skills.map((s) => (
                <label
                  key={s.id}
                  className="flex items-center gap-2 text-xs p-1.5 rounded hover:bg-muted cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedSkillIds.includes(s.id)}
                    onChange={() => toggleSkillSelection(s.id)}
                    className="accent-[#C2410C]"
                  />
                  <span className="truncate">{s.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-border flex justify-end gap-2">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsRoleModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" type="submit" isLoading={isSavingRole} className="font-semibold">
              Save Role
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
