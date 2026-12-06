import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';

export function AdminLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar mode="admin" />
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar mode="admin" />
        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
