import { redirect } from 'next/navigation';

// The 3D desk used to live here while it was a prototype. It is now the home page; old links are sent on.
export default function Page() {
  redirect('/');
}
