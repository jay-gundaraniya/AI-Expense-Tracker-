/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect } from 'react';
import axiosInstance from '@/api/axiosInstance';
import { toast } from 'react-hot-toast';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check user session on initial load (Auto-Login)
  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const response = await axiosInstance.get('/v1/auth/me');
        if (response.data && response.data.data.user) {
          setUser(response.data.data.user);
        }
      } catch {
        // Silently fail auth verification on reload
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    fetchCurrentUser();
  }, []);

  // Register user
  const register = async (name, email, password) => {
    setLoading(true);
    try {
      const response = await axiosInstance.post('/v1/auth/register', { name, email, password });
      setUser(response.data.data.user);
      toast.success('Registration successful! Welcome.');
      return { success: true };
    } catch (error) {
      const errMsg = error.response?.data?.message || 'Registration failed. Please check details.';
      toast.error(errMsg);
      return { success: false, error: errMsg };
    } finally {
      setLoading(false);
    }
  };

  // Login user
  const login = async (email, password) => {
    setLoading(true);
    try {
      const response = await axiosInstance.post('/v1/auth/login', { email, password });
      setUser(response.data.data.user);
      toast.success('Successfully logged in!');
      return { success: true };
    } catch (error) {
      const errMsg = error.response?.data?.message || 'Login failed. Please check your credentials.';
      toast.error(errMsg);
      return { success: false, error: errMsg };
    } finally {
      setLoading(false);
    }
  };

  // Logout user
  const logout = async () => {
    setLoading(true);
    try {
      await axiosInstance.post('/v1/auth/logout');
      setUser(null);
      toast.success('Logged out successfully.');
    } catch {
      toast.error('Logout failed.');
    } finally {
      setLoading(false);
    }
  };

  // Update Profile details
  const updateProfile = async (name, email) => {
    setLoading(true);
    try {
      const response = await axiosInstance.put('/v1/auth/profile', { name, email });
      setUser(response.data.data.user);
      toast.success('Profile updated successfully!');
      return { success: true };
    } catch (error) {
      const errMsg = error.response?.data?.message || 'Profile update failed.';
      toast.error(errMsg);
      return { success: false, error: errMsg };
    } finally {
      setLoading(false);
    }
  };

  // Change Password
  const changePassword = async (currentPassword, newPassword) => {
    setLoading(true);
    try {
      await axiosInstance.put('/v1/auth/change-password', { currentPassword, newPassword });
      toast.success('Password changed successfully!');
      return { success: true };
    } catch (error) {
      const errMsg = error.response?.data?.message || 'Password update failed.';
      toast.error(errMsg);
      return { success: false, error: errMsg };
    } finally {
      setLoading(false);
    }
  };

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    register,
    login,
    logout,
    updateProfile,
    changePassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
