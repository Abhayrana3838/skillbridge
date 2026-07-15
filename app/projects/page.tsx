"use client";
import { useState } from "react";

export default function Projects() {
  const [projects, setProjects] = useState([
    {
      id: 1,
      title: "Bakery Website",
      client: "John Doe",
      status: "in-progress",
      priority: "high",
      dueDate: "2024-01-20",
      tasks: [
        { id: 1, title: "Review AI-generated code", status: "completed" },
        { id: 2, title: "Add checkout system", status: "in-progress" },
        { id: 3, title: "Deploy to production", status: "pending" },
      ],
      aiCode: true,
    },
    {
      id: 2,
      title: "Portfolio Redesign",
      client: "Sarah Smith",
      status: "review",
      priority: "medium",
      dueDate: "2024-01-25",
      tasks: [
        { id: 1, title: "Implement responsive design", status: "completed" },
        { id: 2, title: "Add animations", status: "completed" },
        { id: 3, title: "Client review", status: "in-progress" },
      ],
      aiCode: true,
    },
    {
      id: 3,
      title: "E-commerce Platform",
      client: "Mike Johnson",
      status: "planning",
      priority: "low",
      dueDate: "2024-02-01",
      tasks: [
        { id: 1, title: "Generate AI preview", status: "completed" },
        { id: 2, title: "Backend architecture", status: "pending" },
        { id: 3, title: "Database design", status: "pending" },
      ],
      aiCode: true,
    },
  ]);

  const [draggedProject, setDraggedProject] = useState<any>(null);
  const [selectedProject, setSelectedProject] = useState<any>(null);

  const columns = [
    { id: "planning", title: "Planning", color: "bg-yellow-100 border-yellow-300" },
    { id: "in-progress", title: "In Progress", color: "bg-blue-100 border-blue-300" },
    { id: "review", title: "Review", color: "bg-purple-100 border-purple-300" },
    { id: "completed", title: "Completed", color: "bg-green-100 border-green-300" },
  ];

  const handleDragStart = (project: any) => {
    setDraggedProject(project);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (status: string) => {
    if (draggedProject) {
      setProjects(
        projects.map((p) =>
          p.id === draggedProject.id ? { ...p, status } : p
        )
      );
      setDraggedProject(null);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-red-100 text-red-700";
      case "medium": return "bg-yellow-100 text-yellow-700";
      case "low": return "bg-green-100 text-green-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  const getProjectsByStatus = (status: string) => {
    return projects.filter((p) => p.status === status);
  };

  if (selectedProject) {
    return (
      <div>
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => setSelectedProject(null)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            ← Back
          </button>
          <h1 className="text-2xl font-bold">{selectedProject.title}</h1>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border rounded-xl p-6">
              <h2 className="font-semibold mb-4">Project Details</h2>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Client</label>
                  <p className="text-gray-900">{selectedProject.client}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                  <p className="text-gray-900">{selectedProject.dueDate}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <span className={`px-2 py-1 rounded text-sm ${getPriorityColor(selectedProject.priority)}`}>
                    {selectedProject.status}
                  </span>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">AI Generated</label>
                  <span className="text-indigo-600">{selectedProject.aiCode ? "✓ Yes" : "✗ No"}</span>
                </div>
              </div>
            </div>

            <div className="bg-white border rounded-xl p-6">
              <h2 className="font-semibold mb-4">Tasks</h2>
              <div className="space-y-3">
                {selectedProject.tasks.map((task: any) => (
                  <div
                    key={task.id}
                    className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
                  >
                    <input
                      type="checkbox"
                      checked={task.status === "completed"}
                      className="w-4 h-4 text-indigo-600 rounded"
                      readOnly
                    />
                    <span className={`flex-1 ${task.status === "completed" ? "line-through text-gray-400" : ""}`}>
                      {task.title}
                    </span>
                    <span className={`text-xs px-2 py-1 rounded ${
                      task.status === "completed" ? "bg-green-100 text-green-700" :
                      task.status === "in-progress" ? "bg-blue-100 text-blue-700" :
                      "bg-gray-100 text-gray-700"
                    }`}>
                      {task.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white border rounded-xl p-6">
              <h2 className="font-semibold mb-4">Quick Actions</h2>
              <div className="space-y-2">
                <button className="w-full text-left px-4 py-2 hover:bg-gray-100 rounded-lg transition-colors">
                  📝 Add Task
                </button>
                <button className="w-full text-left px-4 py-2 hover:bg-gray-100 rounded-lg transition-colors">
                  💬 Message Client
                </button>
                <button className="w-full text-left px-4 py-2 hover:bg-gray-100 rounded-lg transition-colors">
                  📁 View Files
                </button>
                <button className="w-full text-left px-4 py-2 hover:bg-gray-100 rounded-lg transition-colors">
                  📊 View Analytics
                </button>
              </div>
            </div>

            {selectedProject.aiCode && (
              <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-xl p-6">
                <h2 className="font-semibold text-indigo-900 mb-2">AI Code Foundation</h2>
                <p className="text-sm text-indigo-700 mb-4">
                  This project started with AI-generated code. View or download the original preview.
                </p>
                <button className="w-full bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors">
                  View AI Preview
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Project Management</h1>
          <p className="text-gray-600">Track your web development projects from AI preview to deployment</p>
        </div>
        <button className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-4 py-2 rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-colors">
          + New Project
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {columns.map((column) => (
          <div
            key={column.id}
            className={`${column.color} border-2 rounded-xl p-4 min-h-[400px]`}
            onDragOver={handleDragOver}
            onDrop={() => handleDrop(column.id)}
          >
            <h2 className="font-semibold mb-4 flex items-center justify-between">
              {column.title}
              <span className="text-sm bg-white px-2 py-1 rounded-full">
                {getProjectsByStatus(column.id).length}
              </span>
            </h2>
            <div className="space-y-3">
              {getProjectsByStatus(column.id).map((project) => (
                <div
                  key={project.id}
                  draggable
                  onDragStart={() => handleDragStart(project)}
                  onClick={() => setSelectedProject(project)}
                  className="bg-white p-4 rounded-lg shadow-sm cursor-move hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-sm">{project.title}</h3>
                    {project.aiCode && (
                      <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded">
                        AI
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-600 mb-2">{project.client}</p>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs px-2 py-0.5 rounded ${getPriorityColor(project.priority)}`}>
                      {project.priority}
                    </span>
                    <span className="text-xs text-gray-500">{project.dueDate}</span>
                  </div>
                  <div className="mt-2 pt-2 border-t">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-200 rounded-full h-1.5">
                        <div
                          className="bg-indigo-600 h-1.5 rounded-full"
                          style={{
                            width: `${(project.tasks.filter((t) => t.status === "completed").length / project.tasks.length) * 100}%`,
                          }}
                        />
                      </div>
                      <span className="text-xs text-gray-600">
                        {project.tasks.filter((t) => t.status === "completed").length}/{project.tasks.length}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
