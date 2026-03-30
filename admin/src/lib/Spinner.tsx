 // Spinner.tsx
"use client";

import React from "react";

const Spinner = () => {
  return (
    <div className="flex items-center justify-center py-6">
      <div className="w-12 h-12 border-4 border-t-blue-500 border-b-blue-500 border-l-gray-200 border-r-gray-200 rounded-full animate-spin"></div>
    </div>
  );
};

export default Spinner;