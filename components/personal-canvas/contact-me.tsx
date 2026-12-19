import { Button } from '@/components/ui/button';
import { Mail, Twitter, Linkedin, Instagram } from 'lucide-react';
import Link from 'next/link';

const YouTubeIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="currentColor"
    stroke="currentColor"
    strokeWidth="0"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path
      d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"
      stroke="none"
    />
  </svg>
);


export function ContactMe() {
  return (
    <footer id="contact" className="bg-primary text-primary-foreground py-16">
      <div className="container">
        <div className="grid md:grid-cols-1 gap-12 items-center text-center md:text-left">
          <div className="max-w-xl mx-auto md:mx-0">
            <h2 className="font-headline text-3xl font-bold">Get in Touch</h2>
            <p className="mt-4 text-primary-foreground/80">
              Have a question, a project idea, or just want to say hello? I'd love to hear from you.
            </p>
            <div className="mt-8 flex space-x-4 justify-center md:justify-start">
              <Button variant="secondary" size="icon" asChild>
                <Link href="mailto:rohithejjaparapu@gmail.com" aria-label="Email">
                  <Mail className="h-5 w-5" />
                </Link>
              </Button>
              <Button variant="secondary" size="icon" asChild>
                <Link href="https://x.com/Dr_Rhodium" target="_blank" rel="noopener noreferrer" aria-label="Twitter">
                  <Twitter className="h-5 w-5" />
                </Link>
              </Button>
              <Button variant="secondary" size="icon" asChild>
                <Link href="https://www.linkedin.com/in/rohith-ejjaparapu-812b3089/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                  <Linkedin className="h-5 w-5" />
                </Link>
              </Button>
              <Button variant="secondary" size="icon" asChild>
                <Link href="https://www.instagram.com/brofessor_rhodium/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                  <Instagram className="h-5 w-5" />
                </Link>
              </Button>
              <Button variant="secondary" size="icon" asChild>
                <Link href="https://www.youtube.com/@Brofessor_Rhodium" target="_blank" rel="noopener noreferrer" aria-label="YouTube">
                  <YouTubeIcon className="h-5 w-5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
        <div className="mt-12 border-t border-primary-foreground/20 pt-8 text-center text-sm text-primary-foreground/60">
            <p>&copy; {new Date().getFullYear()} Rohith Ejjaparapu. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
