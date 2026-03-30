"use client";

import React, { useState, type ReactNode } from "react";
import AdminNavbar from "@/components/Admin/AdminNavbar";
import AdminSidebar from "@/components/Admin/AdminSidebar";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);

  return (
    <div className="flex min-h-screen">
      {/* Sidebar: fixed width and doesn't scroll horizontally */}
      <AdminSidebar
        isOpen={sidebarOpen}
        toggleSidebar={toggleSidebar}
        className="flex-shrink-0 w-64"
      />

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Navbar */}
        <AdminNavbar />

        {/* Page Content */}
        <main className="flex-1 overflow-auto bg-white">
          {/* This div handles horizontal scrolling only for table/content */}
          <div className="w-full overflow-x-auto p-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
