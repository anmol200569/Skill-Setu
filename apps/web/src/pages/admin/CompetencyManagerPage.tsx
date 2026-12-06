import React, { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Plus, Trash2, Pencil, Search, AlertCircle, RefreshCw } from 'lucide-react';

interface RoleSkillDraft {
  skillId: string;
  requiredProficiency: number;
  priority: 'must_have' | 'good_to_have' | 'optional';
  weight: number;
}

export function CompetencyManagerPage() {
  const [activeTab, setActiveTab] = useState<'roles' | 'skills' | 'domains'>('roles');
  const [roles, setRoles] = useState<any[]>([]);
  const [skills, setSkills] = useState<any[]>([]);
  const [domains, setDomains] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [skillSearch, setSkillSearch] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Role Modal (Create / Edit)
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [roleTitle, setRoleTitle] = useState('');
  const [roleCode, setRoleCode] = useState('');
  const [roleDescription, setRoleDescription] = useState('');
  const [roleDemand, setRoleDemand] = useState('High');
  const [roleSkills, setRoleSkills] = useState<RoleSkillDraft[]>([]);
  const [isSavingRole, setIsSavingRole] = useState(false);
  const [confirmDeleteRoleId, setConfirmDeleteRoleId] = useState<string | null>(null);

  // Skill Modal (Create / Edit)
  const [isSkillModalOpen, setIsSkillModalOpen] = useState(false);
  const [editingSkillId, setEditingSkillId] = useState<string | null>(null);
  const [skillDomainId, setSkillDomainId] = useState('');
  const [skillCode, setSkillCode] = useState('');
  const [skillName, setSkillName] = useState('');
  const [skillCategory, setSkillCategory] = useState('Technical');
  const [skillDescription, setSkillDescription] = useState('');
  const [isSavingSkill, setIsSavingSkill] = useState(false);
  const [confirmDeleteSkillId, setConfirmDeleteSkillId] = useState<string | null>(null);

  // Domain Modal (Create / Edit)
  const [isDomainModalOpen, setIsDomainModalOpen] = useState(false);
  const [editingDomainId, setEditingDomainId] = useState<string | null>(null);
  const [domainCode, setDomainCode] = useState('');
  const [domainName, setDomainName] = useState('');
  const [domainDescription, setDomainDescription] = useState('');
  const [isSavingDomain, setIsSavingDomain] = useState(false);
  const [confirmDeleteDomainId, setConfirmDeleteDomainId] = useState<string | null>(null);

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

  // -------- Role Handlers --------
  const openCreateRoleModal = () => {
    setFormError(null);
    setEditingRoleId(null);
    setRoleTitle('');
    setRoleCode('');
    setRoleDescription('');
    setRoleDemand('High');
    setRoleSkills([]);
    setIsRoleModalOpen(true);
  };

  const openEditRoleModal = (role: any) => {
    setFormError(null);
    setEditingRoleId(role.id);
    setRoleTitle(role.title || '');
    setRoleCode(role.code || '');
    setRoleDescription(role.description || '');
    setRoleDemand(role.industryDemand || 'High');
    setRoleSkills(
      (role.skillsRequired || []).map((req: any) => ({
        skillId: req.skillId || req.skill?.id,
        requiredProficiency: req.requiredProficiency ?? 3,
        priority: req.priority || 'must_have',
        weight: req.weight ?? 1.0
      }))
    );
    setIsRoleModalOpen(true);
  };

  const toggleRoleSkill = (skillId: string) => {
    setRoleSkills((prev) => {
      const exists = prev.some((item) => item.skillId === skillId);
      if (exists) {
        return prev.filter((item) => item.skillId !== skillId);
      }
      return [...prev, { skillId, requiredProficiency: 3, priority: 'must_have', weight: 1.0 }];
    });
  };

  const updateRoleSkillDraft = (skillId: string, patch: Partial<RoleSkillDraft>) => {
    setRoleSkills((prev) =>
      prev.map((item) => (item.skillId === skillId ? { ...item, ...patch } : item))
    );
  };

  const handleSaveRole = async (e: React.FormEvent) => {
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
    if (roleSkills.length === 0) {
      setFormError('Select at least one required skill for this career role.');
      return;
    }

    setIsSavingRole(true);
    try {
      const payload = {
        code: roleCode.trim(),
        title: roleTitle.trim(),
        description: roleDescription.trim(),
        industryDemand: roleDemand,
        skills: roleSkills
      };

      if (editingRoleId) {
        await apiClient(`/competency/roles/${editingRoleId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      } else {
        await apiClient('/competency/roles', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }

      setIsRoleModalOpen(false);
      await loadCompetencyData();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save role.');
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

  // -------- Skill Handlers --------
  const openCreateSkillModal = () => {
    setFormError(null);
    setEditingSkillId(null);
    setSkillDomainId(domains[0]?.id || '');
    setSkillCode('');
    setSkillName('');
    setSkillCategory('Technical');
    setSkillDescription('');
    setIsSkillModalOpen(true);
  };

  const openEditSkillModal = (skill: any) => {
    setFormError(null);
    setEditingSkillId(skill.id);
    setSkillDomainId(skill.domainId || skill.domain?.id || domains[0]?.id || '');
    setSkillCode(skill.code || '');
    setSkillName(skill.name || '');
    setSkillCategory(skill.category || 'Technical');
    setSkillDescription(skill.description || '');
    setIsSkillModalOpen(true);
  };

  const handleSaveSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!skillDomainId || skillName.trim().length < 2 || skillCode.trim().length < 2) {
      setFormError('Domain, skill name, and unique code are required.');
      return;
    }
    if (skillDescription.trim().length < 5) {
      setFormError('Please provide a skill description (at least 5 characters).');
      return;
    }

    setIsSavingSkill(true);
    try {
      const payload = {
        domainId: skillDomainId,
        code: skillCode.trim(),
        name: skillName.trim(),
        category: skillCategory.trim() || 'Technical',
        description: skillDescription.trim()
      };

      if (editingSkillId) {
        await apiClient(`/competency/skills/${editingSkillId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      } else {
        await apiClient('/competency/skills', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }

      setIsSkillModalOpen(false);
      await loadCompetencyData();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save skill.');
    } finally {
      setIsSavingSkill(false);
    }
  };

  const handleDeleteSkill = async (id: string) => {
    setActionError(null);
    try {
      await apiClient(`/competency/skills/${id}`, { method: 'DELETE' });
      setConfirmDeleteSkillId(null);
      await loadCompetencyData();
    } catch (err: any) {
      setActionError(err.message || 'Failed to delete skill.');
    }
  };

  // -------- Domain Handlers --------
  const openCreateDomainModal = () => {
    setFormError(null);
    setEditingDomainId(null);
    setDomainCode('');
    setDomainName('');
    setDomainDescription('');
    setIsDomainModalOpen(true);
  };

  const openEditDomainModal = (dom: any) => {
    setFormError(null);
    setEditingDomainId(dom.id);
    setDomainCode(dom.code || '');
    setDomainName(dom.name || '');
    setDomainDescription(dom.description || '');
    setIsDomainModalOpen(true);
  };

  const handleSaveDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (domainName.trim().length < 2 || domainCode.trim().length < 2) {
      setFormError('Domain name and unique code are required.');
      return;
    }
    if (domainDescription.trim().length < 5) {
      setFormError('Please provide a domain description (at least 5 characters).');
      return;
    }

    setIsSavingDomain(true);
    try {
      const payload = {
        code: domainCode.trim(),
        name: domainName.trim(),
        description: domainDescription.trim()
      };

      if (editingDomainId) {
        await apiClient(`/competency/domains/${editingDomainId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      } else {
        await apiClient('/competency/domains', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }

      setIsDomainModalOpen(false);
      await loadCompetencyData();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save domain.');
    } finally {
      setIsSavingDomain(false);
    }
  };

  const handleDeleteDomain = async (id: string) => {
    setActionError(null);
    try {
      await apiClient(`/competency/domains/${id}`, { method: 'DELETE' });
      setConfirmDeleteDomainId(null);
      await loadCompetencyData();
    } catch (err: any) {
      setActionError(err.message || 'Failed to delete domain.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#C2410C] dark:text-orange-400">
            Framework Governance
          </span>
          <h1 className="text-3xl font-serif font-bold text-foreground mt-1">
            Competency Framework Studio
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure domains, skill taxonomies, career roles, and 1–5 proficiency thresholds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === 'roles' && (
            <Button onClick={openCreateRoleModal} className="flex items-center gap-1.5 font-semibold">
              <Plus className="w-4 h-4" />
              Add Career Role
            </Button>
          )}
          {activeTab === 'skills' && (
            <Button onClick={openCreateSkillModal} className="flex items-center gap-1.5 font-semibold">
              <Plus className="w-4 h-4" />
              Add Skill
            </Button>
          )}
          {activeTab === 'domains' && (
            <Button onClick={openCreateDomainModal} className="flex items-center gap-1.5 font-semibold">
              <Plus className="w-4 h-4" />
              Add Domain
            </Button>
          )}
        </div>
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
                  ? 'text-[#C2410C] dark:text-orange-400 border-b-2 border-[#C2410C]'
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
                  ? 'text-[#C2410C] dark:text-orange-400 border-b-2 border-[#C2410C]'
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
                  ? 'text-[#C2410C] dark:text-orange-400 border-b-2 border-[#C2410C]'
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
                  <Button size="sm" onClick={openCreateRoleModal}>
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
                        <div className="flex items-center gap-1.5">
                          <Badge variant="outline">{role.industryDemand} Demand</Badge>
                          <button
                            type="button"
                            aria-label={`Edit ${role.title}`}
                            onClick={() => openEditRoleModal(role)}
                            className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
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
                                {req.weight}x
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
            <div className="space-y-4">
              <div className="bg-card p-3.5 rounded-xl border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative w-full max-w-sm">
                  <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={skillSearch}
                    onChange={(e) => setSkillSearch(e.target.value)}
                    placeholder="Filter skills by name, code, category, or domain..."
                    aria-label="Filter competency skills"
                    className="w-full bg-secondary rounded-lg pl-9 pr-3 py-1.5 text-xs border border-border focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
                  />
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {skills.length} total skills
                </span>
              </div>

              <div className="bg-card rounded-xl border border-border divide-y divide-border text-xs shadow-card">
                {skills.length === 0 ? (
                  <div className="p-10 text-center space-y-3">
                    <p className="text-muted-foreground">No skills configured yet.</p>
                    <Button size="sm" onClick={openCreateSkillModal}>
                      <Plus className="w-3.5 h-3.5 mr-1.5" />
                      Add Skill
                    </Button>
                  </div>
                ) : (
                  skills
                    .filter((skill) =>
                      !skillSearch.trim()
                        ? true
                        : skill.name.toLowerCase().includes(skillSearch.toLowerCase()) ||
                          skill.code.toLowerCase().includes(skillSearch.toLowerCase()) ||
                          (skill.category || '').toLowerCase().includes(skillSearch.toLowerCase()) ||
                          (skill.domain?.name || '').toLowerCase().includes(skillSearch.toLowerCase())
                    )
                    .map((skill) => (
                  <div key={skill.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-sm text-foreground flex items-center gap-2">
                        <span>{skill.name}</span>
                        <Badge variant="outline">{skill.code}</Badge>
                      </div>
                      <div className="text-muted-foreground mt-0.5">
                        Category: {skill.category} • Domain: {skill.domain?.name || 'General'} • Questions: {skill.questionCount ?? 0}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 self-end sm:self-center">
                      <button
                        type="button"
                        aria-label={`Edit ${skill.name}`}
                        onClick={() => openEditSkillModal(skill)}
                        className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {confirmDeleteSkillId === skill.id ? (
                        <div className="flex items-center gap-1">
                          <Button size="sm" variant="danger" onClick={() => handleDeleteSkill(skill.id)}>
                            Confirm
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setConfirmDeleteSkillId(null)}>
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Delete ${skill.name}`}
                          onClick={() => setConfirmDeleteSkillId(skill.id)}
                          className="p-1.5 rounded hover:bg-red-500/10 text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
              </div>
            </div>
          )}

          {activeTab === 'domains' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {domains.length === 0 ? (
                <Card className="col-span-full">
                  <CardContent className="py-10 text-center space-y-3">
                    <p className="text-xs text-muted-foreground">No competency domains configured yet.</p>
                    <Button size="sm" onClick={openCreateDomainModal}>
                      <Plus className="w-3.5 h-3.5 mr-1.5" />
                      Add Domain
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                domains.map((dom) => (
                  <Card key={dom.id}>
                    <CardHeader>
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base font-serif">{dom.name}</CardTitle>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            type="button"
                            aria-label={`Edit ${dom.name}`}
                            onClick={() => openEditDomainModal(dom)}
                            className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteDomainId === dom.id ? (
                            <div className="flex items-center gap-1">
                              <Button size="sm" variant="danger" onClick={() => handleDeleteDomain(dom.id)}>
                                Confirm
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => setConfirmDeleteDomainId(null)}>
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Delete ${dom.name}`}
                              onClick={() => setConfirmDeleteDomainId(dom.id)}
                              className="p-1.5 rounded hover:bg-red-500/10 text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{dom.description}</p>
                    </CardHeader>
                    <CardContent className="flex items-center justify-between">
                      <Badge variant="outline">{dom.skills?.length || 0} Skills Configured</Badge>
                      <span className="text-[11px] font-mono text-muted-foreground">{dom.code}</span>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          )}
        </>
      )}

      {/* Role Create/Edit Modal */}
      <Modal
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
        title={editingRoleId ? 'Edit Career Role & Requirements' : 'Add New Career Role'}
        className="max-w-2xl"
      >
        <form onSubmit={handleSaveRole} className="space-y-4 py-2">
          {formError && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
          </div>

          <div className="space-y-1">
            <label htmlFor="role-desc" className="text-xs font-medium text-foreground/80">
              Role Description
            </label>
            <textarea
              id="role-desc"
              rows={2}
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

          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground/80">
              Required Skills &amp; Proficiency Levels ({roleSkills.length} selected)
            </label>
            <div className="max-h-56 overflow-y-auto border border-border rounded-lg divide-y divide-border bg-secondary/20">
              {skills.map((s) => {
                const draft = roleSkills.find((rs) => rs.skillId === s.id);
                const checked = Boolean(draft);
                return (
                  <div key={s.id} className="p-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleRoleSkill(s.id)}
                        className="accent-[#C2410C]"
                      />
                      <span className="truncate font-medium">{s.name}</span>
                    </label>
                    {draft && (
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <select
                          aria-label={`Required level for ${s.name}`}
                          value={draft.requiredProficiency}
                          onChange={(e) =>
                            updateRoleSkillDraft(s.id, {
                              requiredProficiency: parseInt(e.target.value, 10)
                            })
                          }
                          className="bg-card border border-border rounded px-1.5 py-1 text-[11px]"
                        >
                          {[1, 2, 3, 4, 5].map((lvl) => (
                            <option key={lvl} value={lvl}>
                              Lvl {lvl}/5
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label={`Priority for ${s.name}`}
                          value={draft.priority}
                          onChange={(e) =>
                            updateRoleSkillDraft(s.id, {
                              priority: e.target.value as RoleSkillDraft['priority']
                            })
                          }
                          className="bg-card border border-border rounded px-1.5 py-1 text-[11px]"
                        >
                          <option value="must_have">Must Have</option>
                          <option value="good_to_have">Good to Have</option>
                          <option value="optional">Optional</option>
                        </select>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-border flex justify-end gap-2">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsRoleModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" type="submit" isLoading={isSavingRole} className="font-semibold">
              {editingRoleId ? 'Update Role' : 'Save Role'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Skill Create/Edit Modal */}
      <Modal
        isOpen={isSkillModalOpen}
        onClose={() => setIsSkillModalOpen(false)}
        title={editingSkillId ? 'Edit Skill' : 'Add New Skill'}
        className="max-w-lg"
      >
        <form onSubmit={handleSaveSkill} className="space-y-4 py-2">
          {formError && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label htmlFor="skill-domain" className="text-xs font-medium text-foreground/80">
              Domain
            </label>
            <select
              id="skill-domain"
              value={skillDomainId}
              onChange={(e) => setSkillDomainId(e.target.value)}
              className="w-full bg-secondary rounded-lg p-2 text-xs border border-border mt-1"
            >
              {domains.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              id="skill-name"
              label="Skill Name"
              placeholder="e.g. Prompt Evaluation"
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
            />
            <Input
              id="skill-code"
              label="Skill Code"
              placeholder="e.g. prompt-eval"
              value={skillCode}
              onChange={(e) => setSkillCode(e.target.value)}
            />
          </div>

          <Input
            id="skill-category"
            label="Category"
            placeholder="e.g. Technical, Data, Security, Soft Skills"
            value={skillCategory}
            onChange={(e) => setSkillCategory(e.target.value)}
          />

          <div className="space-y-1">
            <label htmlFor="skill-desc" className="text-xs font-medium text-foreground/80">
              Description
            </label>
            <textarea
              id="skill-desc"
              rows={3}
              value={skillDescription}
              onChange={(e) => setSkillDescription(e.target.value)}
              placeholder="Core concepts and proficiency scope..."
              className="w-full bg-secondary rounded-lg p-2.5 text-xs border border-border"
            />
          </div>

          <div className="pt-4 border-t border-border flex justify-end gap-2">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsSkillModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" type="submit" isLoading={isSavingSkill} className="font-semibold">
              {editingSkillId ? 'Update Skill' : 'Save Skill'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Domain Create/Edit Modal */}
      <Modal
        isOpen={isDomainModalOpen}
        onClose={() => setIsDomainModalOpen(false)}
        title={editingDomainId ? 'Edit Competency Domain' : 'Add Competency Domain'}
        className="max-w-lg"
      >
        <form onSubmit={handleSaveDomain} className="space-y-4 py-2">
          {formError && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              id="domain-name"
              label="Domain Name"
              placeholder="e.g. Digital Safety"
              value={domainName}
              onChange={(e) => setDomainName(e.target.value)}
            />
            <Input
              id="domain-code"
              label="Domain Code"
              placeholder="e.g. digital-safety"
              value={domainCode}
              onChange={(e) => setDomainCode(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="domain-desc" className="text-xs font-medium text-foreground/80">
              Description
            </label>
            <textarea
              id="domain-desc"
              rows={3}
              value={domainDescription}
              onChange={(e) => setDomainDescription(e.target.value)}
              placeholder="Scope of skills covered in this competency domain..."
              className="w-full bg-secondary rounded-lg p-2.5 text-xs border border-border"
            />
          </div>

          <div className="pt-4 border-t border-border flex justify-end gap-2">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsDomainModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" type="submit" isLoading={isSavingDomain} className="font-semibold">
              {editingDomainId ? 'Update Domain' : 'Save Domain'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
