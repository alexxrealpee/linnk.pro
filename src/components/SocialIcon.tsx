import {
  Github,
  Globe,
  Instagram,
  Linkedin,
  Mail,
  MessageCircle,
  Music2,
  Twitter,
  Youtube,
} from "lucide-react";
import type { SocialPlatform } from "@/types";

export function SocialIcon({
  platform,
  size = 18,
}: {
  platform: SocialPlatform;
  size?: number;
}) {
  switch (platform) {
    case "instagram":
      return <Instagram size={size} />;
    case "twitter":
      return <Twitter size={size} />;
    case "tiktok":
      return <Music2 size={size} />;
    case "youtube":
      return <Youtube size={size} />;
    case "linkedin":
      return <Linkedin size={size} />;
    case "github":
      return <Github size={size} />;
    case "whatsapp":
      return <MessageCircle size={size} />;
    case "email":
      return <Mail size={size} />;
    case "website":
    default:
      return <Globe size={size} />;
  }
}
