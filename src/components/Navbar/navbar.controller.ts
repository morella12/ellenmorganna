import {useEffect, useMemo, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';

export const useNavbarBackground = (threshold = 10) => {
  const [hasBackground, setHasBackground] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setHasBackground(window.scrollY > threshold);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, {passive: true});

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [threshold]);

  return {hasBackground};
};

export const useNavbarController = () => {
  const locale = useLocale();
  const t = useTranslations('nav');

  const {hasBackground} = useNavbarBackground();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const closeMobileMenu = () => setIsMobileMenuOpen(false);
  const toggleMobileMenu = () => setIsMobileMenuOpen((open) => !open);

  const classButton =
    'uppercase text-lg hover:text-light-gray transition-colors w-full text-left md:w-auto';

  const navItems = useMemo(
    () => [
      {key: 'home' as const, label: t('home')},
      {key: 'about' as const, label: t('about')},
      {key: 'services' as const, label: t('services')},
      {key: 'portfolio' as const, label: t('portfolio')},
      {key: 'contact' as const, label: t('contact')},
    ],
    [t],
  );

  const localeLinkClass = (code: 'pt' | 'en') =>
    `inline-flex rounded-sm ring-offset-2 ring-offset-transparent transition-opacity hover:opacity-90 ${
      locale === code ? 'ring-2 ring-cyan-400 opacity-100' : 'opacity-70'
    }`;

  return {
    locale,
    navItems,
    classButton,
    hasBackground,
    isMobileMenuOpen,
    closeMobileMenu,
    toggleMobileMenu,
    localeLinkClass,
  };
};
