import { useEffect } from "react";
import { assets } from "../assets/assets";

// The shared frame of the login and register dialogs
const AuthModal = ({ title, subtitle, onClose, children }) => {
  useEffect(() => {
    const onKeyDown = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/40 backdrop-blur-sm px-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm bg-white rounded-xl shadow-lg p-6"
      >
        <div className="flex flex-col items-center mb-6">
          <img src={assets.Logo} className="w-10 mb-1" alt="" />
          <p className="text-lg font-bold text-[#004d40]">Outlease</p>
        </div>
        <div className="text-center mb-6">
          <h2 className="text-2xl font-semibold text-gray-800">{title}</h2>
          <p className="text-gray-500 text-xs mt-1">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );
};

export default AuthModal;
