//useState aur sessionStorage (browser events) using  so put use clint (imp)


"use client";

import { useState } from "react";
import AuthForm from "@/components/AuthForm";
import EmployeeDashboard from "@/components/EmployeeDashboard";
import ThemeToggle from "@/components/ThemeToggle";
import {
  clearEmployeeUser,
  getSavedEmployeeUser,
  saveEmployeeUser,
} from "@/utils/authStorage";

// Lazy Initialisation   (no function call use or pass self refrence) so react check at first its component (sessionStorage) 
// (! at render) Good for performance
export default function Home() {
  const [isDark, setIsDark] = useState(false);
  const [user, setUser] = useState(getSavedEmployeeUser);   // 

// React ki user state and sessionStorage(saveEmployeeUser) together in sync
  const handleAuthenticated = (nextUser) => {
    setUser(nextUser);
    saveEmployeeUser(nextUser);
  };

// React ki user state and sessionStorage(saveEmployeeUser) together in sync
  const handleUpdateUser = (updatedUser) => {
    setUser(updatedUser);
    saveEmployeeUser(updatedUser);
  };

// clean guard clause (login empdashboard    will render)
  const handleSignOut = () => {
    setUser(null);
    clearEmployeeUser();
  };

  if (user) {
    return (
      <EmployeeDashboard
        user={user}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onUpdateUser={handleUpdateUser}
        onSignOut={handleSignOut}
      />
    );
  }

  // aut+themTogg   wrapper render happen
  return (
    <div
      className={`min-h-screen transition-colors duration-300 flex items-center justify-center p-4 sm:p-8 font-sans ${
        isDark
          ? "bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100"
          : "bg-gradient-to-br from-slate-100 via-white to-indigo-50 text-slate-900"
      }`}
    >
      <ThemeToggle
        isDark={isDark}
        onToggle={() => setIsDark((prev) => !prev)}
        className="fixed top-4 right-4 z-50"
      />
      <AuthForm isDark={isDark} onAuthenticated={handleAuthenticated} />
    </div>
  );
}



// its main entry page .  Manage (theme and loogin) of user state 
//? login EmpDashBord   :  AuthForm 