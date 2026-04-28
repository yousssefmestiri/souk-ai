import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm text-sm font-medium ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:cursor-pointer active:scale-95',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        outline: 'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 rounded-md px-3',
        lg: 'h-11 rounded-md px-8',
        icon: 'h-10 w-10',
      },
      shape: {
        pill: 'rounded-full',
        square: 'rounded-none',
        'rounded-lg': 'rounded-lg',
        'rounded-xl': 'rounded-xl',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

// Color variants using Tailwind's color system
const colorVariants = {
  primary: {
    solid: 'bg-primary text-primary-foreground hover:bg-primary/90',
    outline: 'border-primary text-primary bg-transparent hover:bg-primary hover:text-primary-foreground',
    ghost: 'hover:bg-primary/10 hover:text-primary text-primary',
    light: 'bg-primary/10 text-primary hover:bg-primary/20',
  },
  secondary: {
    solid: 'bg-secondary text-secondary-foreground hover:bg-secondary/90',
    outline: 'border-secondary text-secondary bg-transparent hover:bg-secondary hover:text-secondary-foreground',
    ghost: 'hover:bg-secondary/10 hover:text-secondary text-secondary',
    light: 'bg-secondary/10 text-secondary hover:bg-secondary/20',
  },
  success: {
    solid: 'bg-green-600 text-white hover:bg-green-700 dark:bg-green-500 dark:hover:bg-green-600',
    outline: 'border-green-600 text-green-600 bg-transparent hover:bg-green-600 hover:text-white',
    ghost: 'hover:bg-green-50 hover:text-green-600 text-green-600',
    light: 'bg-green-50 text-green-600 hover:bg-green-100 dark:bg-green-950/30',
  },
  error: {
    solid: 'bg-red-600 text-white hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600',
    outline: 'border-red-600 text-red-600 bg-transparent hover:bg-red-600 hover:text-white',
    ghost: 'hover:bg-red-50 hover:text-red-600 text-red-600',
    light: 'bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-950/30',
  },
  warning: {
    solid: 'bg-yellow-500 text-black hover:bg-yellow-600 dark:bg-yellow-500 dark:hover:bg-yellow-600',
    outline: 'border-yellow-500 text-yellow-600 bg-transparent hover:bg-yellow-500 hover:text-black',
    ghost: 'hover:bg-yellow-50 hover:text-yellow-600 text-yellow-600',
    light: 'bg-yellow-50 text-yellow-600 hover:bg-yellow-100 dark:bg-yellow-950/30',
  },
  info: {
    solid: 'bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600',
    outline: 'border-blue-600 text-blue-600 bg-transparent hover:bg-blue-600 hover:text-white',
    ghost: 'hover:bg-blue-50 hover:text-blue-600 text-blue-600',
    light: 'bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-950/30',
  },
  purple: {
    solid: 'bg-purple-600 text-white hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-600',
    outline: 'border-purple-600 text-purple-600 bg-transparent hover:bg-purple-600 hover:text-white',
    ghost: 'hover:bg-purple-50 hover:text-purple-600 text-purple-600',
    light: 'bg-purple-50 text-purple-600 hover:bg-purple-100 dark:bg-purple-950/30',
  },
  pink: {
    solid: 'bg-pink-600 text-white hover:bg-pink-700 dark:bg-pink-500 dark:hover:bg-pink-600',
    outline: 'border-pink-600 text-pink-600 bg-transparent hover:bg-pink-600 hover:text-white',
    ghost: 'hover:bg-pink-50 hover:text-pink-600 text-pink-600',
    light: 'bg-pink-50 text-pink-600 hover:bg-pink-100 dark:bg-pink-950/30',
  },
  slate: {
    solid: 'bg-slate-700 text-white hover:bg-slate-800 dark:bg-slate-600 dark:hover:bg-slate-700',
    outline: 'border-slate-600 text-slate-600 bg-transparent hover:bg-slate-600 hover:text-white',
    ghost: 'hover:bg-slate-50 hover:text-slate-600 text-slate-600',
    light: 'bg-slate-50 text-slate-600 hover:bg-slate-100 dark:bg-slate-950/30',
  },
};

const getColorStyles = (color, variantType = 'solid') => {
  if (!color || color === 'default') return '';
  return colorVariants[color]?.[variantType] || colorVariants.primary[variantType];
};

const Button = React.forwardRef(
  ({ 
    className, 
    variant = 'default', 
    size = 'default', 
    shape, 
    color = 'primary',
    colorVariant = 'solid',
    asChild = false, 
    ...props 
  }, ref) => {
    const Comp = asChild ? Slot : 'button';
    
    // Determine if we should use color-based styling
    const isColorOverride = color && color !== 'default' && variant !== 'link';
    const colorStyle = isColorOverride ? getColorStyles(color, colorVariant) : '';
    
    // For default variant with custom color
    let finalVariant = variant;
    if (isColorOverride && variant === 'default') {
      finalVariant = 'customColor';
    }
    
    return (
      <Comp
        className={cn(
          buttonVariants({ 
            variant: finalVariant === 'customColor' ? 'default' : variant, 
            size, 
            shape 
          }),
          colorStyle,
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);

// Predefined color buttons for common use cases
const SuccessButton = (props) => <Button color="success" {...props} />;
const ErrorButton = (props) => <Button color="error" {...props} />;
const WarningButton = (props) => <Button color="warning" {...props} />;
const InfoButton = (props) => <Button color="info" {...props} />;
const PurpleButton = (props) => <Button color="purple" {...props} />;
const PinkButton = (props) => <Button color="pink" {...props} />;

Button.displayName = 'Button';

export { 
  Button, 
  buttonVariants,
  SuccessButton,
  ErrorButton,
  WarningButton,
  InfoButton,
  PurpleButton,
  PinkButton
};