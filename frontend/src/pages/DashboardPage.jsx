import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { FolderOpen } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import Sidebar from '../components/Sidebar';
import CreateProjectModal from '../components/CreateProjectModal';
import ConfirmModal from '../components/ConfirmModal';
import TaskBoard from '../components/TaskBoard';
import { getErrorMessage } from '../utils/getErrorMessage';

export default function DashboardPage() {
    const { user, logout } = useAuth();

    const [projects, setProjects] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [loading, setLoading] = useState(true);

    const [createOpen, setCreateOpen] = useState(false);
    const [projectToDelete, setProjectToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    // Load projects when the Dashboard mounts
    useEffect(() => {
        const loadProjects = async () => {
            try {
                const { data } = await api.get('/projects');
                setProjects(data.projects);
                if (data.projects.length > 0) setSelectedId(data.projects[0].id);
            } catch {
                toast.error('Unable to load projects');
            } finally {
                setLoading(false);
            }
        };
        loadProjects();
    }, []);

    const handleCreateProject = useCallback(async (name) => {
        try {
            const { data } = await api.post('/projects', { name });
            setProjects((prev) => [...prev, data.project]);
            setSelectedId(data.project.id);
            toast.success('Project created');
            return true;
        } catch (error) {
            toast.error(getErrorMessage(error, 'Unable to create project'));
            return false;
        }
    }, []);

    const handleDeleteProject = async () => {
        setDeleting(true);
        try {
            await api.delete(`/projects/${projectToDelete.id}`);
            const remaining = projects.filter((p) => p.id !== projectToDelete.id);
            setProjects(remaining);
            // If we deleted the selected project, select the first remaining one
            if (selectedId === projectToDelete.id) {
                setSelectedId(remaining.length > 0 ? remaining[0].id : null);
            }
            toast.success('Project deleted');
            setProjectToDelete(null);
        } catch {
            toast.error('Unable to delete project');
        } finally {
            setDeleting(false);
        }
    };

    const selectedProject = projects.find((p) => p.id === selectedId);

    return (
        <div className="flex min-h-screen">
            <Sidebar
                user={user}
                projects={projects}
                selectedId={selectedId}
                loading={loading}
                onSelect={setSelectedId}
                onAdd={() => setCreateOpen(true)}
                onDelete={setProjectToDelete}
                onLogout={logout}
            />

            {/* Main Container */}
            <main className="flex-1 p-8">
                {selectedProject ? (
                    <TaskBoard key={selectedProject.id} project={selectedProject} />
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center text-ink-muted">
                        <FolderOpen size={48} className="mb-4 text-primary-300" />
                        <p className="text-lg font-medium text-ink">No project selected</p>
                        <p className="mt-1">Create a project in the sidebar to get started.</p>
                    </div>
                )}
            </main>

            <CreateProjectModal
                open={createOpen}
                onClose={() => setCreateOpen(false)}
                onCreate={handleCreateProject}
            />

            <ConfirmModal
                open={projectToDelete !== null}
                onClose={() => setProjectToDelete(null)}
                onConfirm={handleDeleteProject}
                loading={deleting}
                title="Delete project"
                message={
                    projectToDelete
                        ? `Are you sure you want to delete "${projectToDelete.name}"? All tasks in this project will be deleted and this action cannot be undone.`
                        : ''
                }
            />
        </div>
    );
}