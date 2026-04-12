import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, User } from "lucide-react";

export default function Profile() {
  const [, setLocation] = useLocation();
  const [name, setName] = useState("User");
  const [email, setEmail] = useState("abc@gmail.com");
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");

  useEffect(() => {
    const savedName = localStorage.getItem("donut_name");
    const savedEmail = localStorage.getItem("donut_email");
    if (savedName) setName(savedName);
    if (savedEmail) setEmail(savedEmail);
  }, []);

  const handleEditProfile = () => {
    if (editing) {
      if (editName.trim()) {
        localStorage.setItem("donut_name", editName.trim());
        setName(editName.trim());
      }
      if (editEmail.trim()) {
        localStorage.setItem("donut_email", editEmail.trim());
        setEmail(editEmail.trim());
      }
      setEditing(false);
    } else {
      setEditName(name);
      setEditEmail(email);
      setEditing(true);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("donut_name");
    localStorage.removeItem("donut_email");
    setName("User");
    setEmail("abc@gmail.com");
    setLocation("/");
  };

  return (
    <div className="donut-outer">
      <div className="donut-gradient-border">
        <div className="donut-app">
          {/* Header */}
          <div className="flex items-center px-4 pt-5 pb-2">
            <button
              onClick={() => setLocation("/")}
              className="w-9 h-9 flex items-center justify-center rounded-full text-white hover:bg-white/10 transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          </div>

          {/* Profile Content */}
          <div className="flex-1 flex flex-col items-center justify-center px-8 gap-4">
            {/* Avatar */}
            <div className="w-24 h-24 rounded-full bg-[#FF66B2] flex items-center justify-center mb-2">
              <User className="w-12 h-12 text-white" strokeWidth={1.5} />
            </div>

            {/* Name */}
            {editing ? (
              <input
                className="text-white text-2xl font-bold bg-transparent border-b border-white/30 outline-none text-center w-full max-w-[220px]"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Your name"
              />
            ) : (
              <p className="text-white text-2xl font-bold">{name}</p>
            )}

            {/* Email */}
            {editing ? (
              <input
                className="text-gray-400 text-sm bg-transparent border-b border-white/20 outline-none text-center w-full max-w-[240px]"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                placeholder="Your email"
              />
            ) : (
              <p className="text-gray-400 text-sm">{email}</p>
            )}

            {/* Buttons */}
            <div className="flex flex-col items-center gap-3 mt-4 w-full max-w-[200px]">
              <button
                onClick={handleEditProfile}
                className="w-full py-3 rounded-full text-white font-semibold text-sm transition active:scale-95"
                style={{ background: "#FF66B2" }}
              >
                {editing ? "Save profile" : "Edit profile"}
              </button>
              <button
                onClick={handleLogout}
                className="w-full py-3 rounded-full text-black font-semibold text-sm transition active:scale-95"
                style={{ background: "#A3FF33" }}
              >
                log out
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
