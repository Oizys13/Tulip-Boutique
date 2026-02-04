import React from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useNavigate } from 'react-router-dom';

type LoginFormValues = {
  email: string;
  password: string;
};

const LoginForm = () => {
  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormValues>();
  const navigate = useNavigate();

  const onSubmit = (data: LoginFormValues) => {
    // In a real app, you would send the data to your backend for authentication
    // For demo purposes, we'll just navigate to the admin dashboard
    if (data.email === 'admin@tulipwear.com' && data.password === 'password') {
      navigate('/admin/dashboard');
    } else {
      alert('Identifiants incorrects');
    }
  };

  return (
    <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-playfair font-semibold text-tulip-charcoal">
          Administrator Login
        </h2>
        <p className="text-tulip-charcoal/70 mt-2">
          Please log in to access the admin panel
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            className="input-field"
            placeholder="your@email.com"
            {...register("email", {
              required: "Email is required",
              pattern: {
                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                message: "Invalid email address"
              }
            })}
          />
          {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            className="input-field"
            placeholder="••••••••"
            {...register("password", {
              required: "Password is required"
            })}
          />
          {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password.message}</p>}
        </div>

        <div className="flex items-center justify-between">
          <a href="#" className="text-sm text-tulip-charcoal/70 hover:text-tulip-charcoal transition-colors">
            Forgot password?
          </a>
        </div>

        <Button type="submit" className="w-full btn-primary">
          Log In
        </Button>
      </form>
    </div>
  );
};

export default LoginForm;
