import BrandSkinProvider from '@/components/BrandSkinProvider';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <BrandSkinProvider>{children}</BrandSkinProvider>;
}
