/* eslint-disable react-hooks/incompatible-library */
import { useForm } from 'react-hook-form';
import { useAuth } from '@/context/AuthContext';

const Profile = () => {
  const { user, updateProfile, changePassword, loading } = useAuth();

  // Profile Edit form hook
  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
  } = useForm({
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
    },
  });

  // Password Change form hook
  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    formState: { errors: passwordErrors },
    reset: resetPasswordForm,
    watch,
  } = useForm();

  const newPasswordValue = watch('newPassword');

  const onUpdateProfile = async (data) => {
    await updateProfile(data.name, data.email);
  };

  const onChangePassword = async (data) => {
    const res = await changePassword(data.currentPassword, data.newPassword);
    if (res?.success) {
      resetPasswordForm();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Account Settings</h1>
        <p className="text-sm text-slate-500 mt-1">Manage your personal information and security.</p>
      </div>

      {/* USER INFO CARD */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex items-center gap-5">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-2xl font-bold text-white uppercase shadow-lg shadow-sky-500/10">
          {user?.name?.charAt(0) || 'U'}
        </div>
        <div>
          <h2 className="text-lg font-bold">{user?.name}</h2>
          <p className="text-sm text-slate-500">{user?.email}</p>
          <p className="text-xs text-slate-600 mt-1">Member since {new Date(user?.createdAt || Date.now()).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile details Update */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold">Personal Information</h2>
          <form onSubmit={handleProfileSubmit(onUpdateProfile)} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Full Name</label>
              <input
                type="text"
                {...registerProfile('name', { required: 'Name is required' })}
                className={`w-full px-4 py-2.5 bg-slate-800/40 border rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all text-sm ${
                  profileErrors.name ? 'border-red-500/50' : 'border-slate-800'
                }`}
              />
              {profileErrors.name && <p className="text-red-500 text-xs">{profileErrors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Email Address</label>
              <input
                type="email"
                {...registerProfile('email', {
                  required: 'Email is required',
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: 'Invalid email format',
                  },
                })}
                className={`w-full px-4 py-2.5 bg-slate-800/40 border rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all text-sm ${
                  profileErrors.email ? 'border-red-500/50' : 'border-slate-800'
                }`}
              />
              {profileErrors.email && <p className="text-red-500 text-xs">{profileErrors.email.message}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-sky-600 hover:bg-sky-500 transition-colors font-semibold rounded-xl text-white text-sm shadow-md disabled:bg-sky-800/60"
            >
              Save Changes
            </button>
          </form>
        </div>

        {/* Password Change */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold">Update Password</h2>
          <form onSubmit={handlePasswordSubmit(onChangePassword)} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Current Password</label>
              <input
                type="password"
                placeholder="••••••••"
                {...registerPassword('currentPassword', { required: 'Current password is required' })}
                className={`w-full px-4 py-2.5 bg-slate-800/40 border rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all text-sm ${
                  passwordErrors.currentPassword ? 'border-red-500/50' : 'border-slate-800'
                }`}
              />
              {passwordErrors.currentPassword && <p className="text-red-500 text-xs">{passwordErrors.currentPassword.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">New Password</label>
              <input
                type="password"
                placeholder="••••••••"
                {...registerPassword('newPassword', {
                  required: 'New password is required',
                  minLength: { value: 6, message: 'Must be at least 6 characters' },
                })}
                className={`w-full px-4 py-2.5 bg-slate-800/40 border rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all text-sm ${
                  passwordErrors.newPassword ? 'border-red-500/50' : 'border-slate-800'
                }`}
              />
              {passwordErrors.newPassword && <p className="text-red-500 text-xs">{passwordErrors.newPassword.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Confirm New Password</label>
              <input
                type="password"
                placeholder="••••••••"
                {...registerPassword('confirmNewPassword', {
                  required: 'Please confirm new password',
                  validate: (val) => val === newPasswordValue || 'Passwords do not match',
                })}
                className={`w-full px-4 py-2.5 bg-slate-800/40 border rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all text-sm ${
                  passwordErrors.confirmNewPassword ? 'border-red-500/50' : 'border-slate-800'
                }`}
              />
              {passwordErrors.confirmNewPassword && <p className="text-red-500 text-xs">{passwordErrors.confirmNewPassword.message}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-sky-600 hover:bg-sky-500 transition-colors font-semibold rounded-xl text-white text-sm shadow-md disabled:bg-sky-800/60"
            >
              Change Password
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Profile;
