"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Package,
  Settings,
  Menu,
  X,
  ChevronDown,
  Flag,
  Sun,
  Tag,
  Film,
  Palette,
  Music,
  BookAudio,
  CircleDollarSign,
  ReceiptText,
  Warehouse,
  Database,
  User,
  List,
  Clock,
  Video,
  ThumbsUp,
  Megaphone,
  HelpCircle,
} from "lucide-react";

type SidebarProps = {
  isOpen: boolean;
  toggleSidebar: () => void;
};

const menuItems = [
  {
    icon: <LayoutDashboard className="w-5 h-5" />,
    label: "Dashboard",
    href: "/admin/dashboard",
  },

  // ✅ Dropdown 1
  {
    icon: <Package className="w-5 h-5" />,
    label: "Master",
    children: [
      { label: "Categories", href: "/admin/category" },
      { label: "Brands", href: "/admin/brands" },
      { label: "Season", href: "/admin/season" },
      { label: "Banner", href: "/admin/banner" },
    ],
  },

  // ✅ Dropdown 2
  {
    icon: <Warehouse className="w-5 h-5" />,
    label: "Production",
    children: [{ label: "Inventory", href: "/admin/inventory" }],
  },

  // ✅ Dropdown 3

  { icon: <Sun className="w-5 h-5" />, label: "BOM", href: "/admin/bom" },
  {
    icon: <Flag className="w-5 h-5" />,
    label: "Costing",
    href: "/admin/costing",
  },
  {
    icon: <Tag className="w-5 h-5" />,
    label: "Products",
    href: "/admin/product",
  },
];

const libraryItems = [
  {
    icon: <List className="w-5 h-5" />,
    label: "Orders",
    href: "/admin/orders",
  },
  {
    icon: <Clock className="w-5 h-5" />,
    label: "Payment",
    href: "/admin/payment",
  },
  {
    icon: <Video className="w-5 h-5" />,
    label: "Review",
    href: "/admin/review",
  },
  {
    icon: <ThumbsUp className="w-5 h-5" />,
    label: "Liked",
    href: "/admin/liked",
  },
];

const bottomItems = [
  {
    icon: <Settings className="w-5 h-5" />,
    label: "Admin",
    children: [
      { label: "Users", href: "/admin/users" },
      { label: "Roles", href: "/admin/roles" },
      { label: "Permissions", href: "/admin/permissions" },
    ],
  },
  {
    icon: <Megaphone className="w-5 h-5" />,
    label: "Advertise",
    href: "/admin/advertise",
  },
  {
    icon: <Settings className="w-5 h-5" />,
    label: "Settings",
    href: "/admin/settings",
  },
  {
    icon: <HelpCircle className="w-5 h-5" />,
    label: "Help",
    href: "/admin/help",
  },
];

const Sidebar = ({ isOpen, toggleSidebar }: SidebarProps) => {
  // ✅ MULTIPLE DROPDOWN STATE
  const [openDropdowns, setOpenDropdowns] = useState<number[]>([]);

  const toggleDropdown = (idx: number) => {
    setOpenDropdowns(
      (prev) =>
        prev.includes(idx)
          ? prev.filter((i) => i !== idx) // close
          : [...prev, idx], // open
    );
  };

  const renderMenu = (items: any[]) =>
    items.map((item, idx) => {
      const isDropdown = item.children;
      const isActive = openDropdowns.includes(idx);

      return (
        <div key={idx}>
          {/* Parent */}
          {isDropdown ? (
            <div
              onClick={() => toggleDropdown(idx)}
              className="flex items-center p-2 rounded hover:bg-gray-100 cursor-pointer transition"
            >
              <div className="w-6 flex justify-center">{item.icon}</div>

              <span
                className={`flex-1 whitespace-nowrap transition-all duration-300
                ${isOpen ? "opacity-100 max-w-full ml-3" : "opacity-0 max-w-0 overflow-hidden ml-0"}`}
              >
                {item.label}
              </span>

              {/* Arrow */}
              {isOpen && (
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    isActive ? "rotate-180" : ""
                  }`}
                />
              )}
            </div>
          ) : (
            <Link
              href={item.href}
              className="flex items-center p-2 rounded hover:bg-gray-100 transition"
            >
              <div className="w-6 flex justify-center">{item.icon}</div>

              <span
                className={`whitespace-nowrap transition-all duration-300
                ${isOpen ? "opacity-100 max-w-full ml-3" : "opacity-0 max-w-0 overflow-hidden ml-0"}`}
              >
                {item.label}
              </span>
            </Link>
          )}

          {/* Children */}
          {isDropdown && isActive && isOpen && (
            <div className="ml-8 mt-1 space-y-1">
              {item.children.map((child: any, cIdx: number) => (
                <Link
                  key={cIdx}
                  href={child.href}
                  className="flex items-center text-sm p-2 rounded hover:bg-gray-100"
                >
                  {/* Dot */}
                  <span className="w-1.5 h-1.5 bg-gray-500 rounded-full mr-3"></span>

                  {child.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      );
    });

  return (
    <aside
      className={`bg-white border-r flex flex-col transition-all duration-300
      ${isOpen ? "w-64" : "w-16 overflow-hidden"} sticky top-0 h-screen`}
    >
      {/* Header */}
      <div className="flex items-center h-16 border-b px-2">
        <img
          src="/images/logo.png"
          className={`h-10 w-10 ${isOpen ? "mr-2" : "mx-auto"}`}
        />

        {isOpen && <span className="font-bold text-lg">MYSMME</span>}

        {isOpen && (
          <button onClick={toggleSidebar} className="ml-auto">
            <X />
          </button>
        )}
      </div>

      {/* Collapse Button */}
      {!isOpen && (
        <div className="flex justify-center mt-2">
          <button onClick={toggleSidebar}>
            <Menu />
          </button>
        </div>
      )}

      {/* Menu */}
      <nav className="flex-1 overflow-y-auto px-2 space-y-6 mt-2">
        <div>{renderMenu(menuItems)}</div>

        <div className="border-t pt-3">{renderMenu(libraryItems)}</div>

        <div className="border-t pt-3">{renderMenu(bottomItems)}</div>
      </nav>
    </aside>
  );
};

export default Sidebar;
