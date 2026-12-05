import { AiFillFacebook, AiFillInstagram, AiFillLinkedin, AiFillYoutube } from "react-icons/ai";
import { Typography, Divider } from "@mui/material";
import NavLinkAdapter from "@fuse/core/NavLinkAdapter";
import { Link } from "react-router-dom";

// Only links that have a real page. (Removed 2 Dec 2026: Store Locations, Our Blog, Reviews, FAQ, Shipping, Live chat, Contact Us and the whole
// Shop column: no page behind them, or a placeholder page. Add a link back only when its page is real.)
const companyLinks = [
  { name: "About us", link: "/about" },
  { name: "Contact", link: "/contact" },
  { name: "Whitepaper", link: "/documents/africanshops-whitepaper.pdf", file: true },
];

const columns = [
  { title: "Explore", links: [
    { name: "Marketplace", link: "/marketplace/shop" },
    { name: "Hotels & apartments", link: "/bookings/listings" },
    { name: "Food & dining", link: "/foodmarts/listings" },
    { name: "Real estate", link: "/realestate/listings" },
    { name: "Engineering", link: "/engineering/find-shops" },
  ] },
  { title: "Company", links: companyLinks },
  { title: "Work with us", links: [
    { name: "Partner with us", link: "/contact" },
    { name: "Careers", link: "/careers" },
    { name: "Deals", link: "/deals" },
  ] },
];

function FooterAfricanshops() {
  return (
    <footer
      className="text-white border-t-4 border-orange-500"
      style={{
        background: "linear-gradient(to bottom right, #111827, #1f2937, #000000)",
      }}
    >
      {/* Main Footer Content */}
      <div className="mx-auto w-full max-w-[1500px]" style={{ padding: "48px 24px" }}>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-10">
          {/* Brand Section */}
          <div className="space-y-6 col-span-2">
            <Link
              to="/"
              className="inline-flex items-center space-x-3 group"
              style={{ textDecoration: "none" }}
            >
              <img
                src="/assets/images/afslogo/afslogo.png"
                width={48}
                height={48}
                alt="Africanshops Logo"
                className="transition-transform group-hover:scale-110 duration-300"
              />
              <Typography className="text-xl font-bold text-white hover:text-orange-500 transition-colors duration-300">
                Africanshops
              </Typography>
            </Link>

            <Typography className="text-gray-400 leading-relaxed max-w-xs">
              Nurturing African businesses and ideologies. Your gateway to authentic African
              commerce.
            </Typography>

            {/* Social Media Icons */}
            <div className="flex items-center space-x-4">
              <a
                href="https://www.facebook.com/profile.php?id=61562925941311"
                target="_blank"
                rel="noopener noreferrer"
                style={{ width: 40, height: 40 }}
                className="bg-gray-800 rounded-full flex items-center justify-center hover:bg-orange-600 transition-all duration-300 transform hover:scale-110"
                aria-label="Facebook"
              >
                <AiFillFacebook size={20} />
              </a>
              <a
                href="https://www.linkedin.com/company/africanshops-platform/"
                target="_blank"
                rel="noopener noreferrer"
                style={{ width: 40, height: 40 }}
                className="bg-gray-800 rounded-full flex items-center justify-center hover:bg-orange-600 transition-all duration-300 transform hover:scale-110"
                aria-label="LinkedIn"
              >
                <AiFillLinkedin size={20} />
              </a>
              <a
                href="https://www.instagram.com/africanshops.media/"
                target="_blank"
                rel="noopener noreferrer"
                style={{ width: 40, height: 40 }}
                className="bg-gray-800 rounded-full flex items-center justify-center hover:bg-orange-600 transition-all duration-300 transform hover:scale-110"
                aria-label="Instagram"
              >
                <AiFillInstagram size={20} />
              </a>
              <a
                href="https://www.youtube.com/@africanshops"
                target="_blank"
                rel="noopener noreferrer"
                style={{ width: 40, height: 40 }}
                className="bg-gray-800 rounded-full flex items-center justify-center hover:bg-orange-600 transition-all duration-300 transform hover:scale-110"
                aria-label="YouTube"
              >
                <AiFillYoutube size={20} />
              </a>
            </div>
          </div>

          {columns.map((column) => (
            <div key={column.title} className="space-y-4">
              <Typography variant="h6" className="font-bold text-white">
                {column.title}
              </Typography>
              <ul className="space-y-3">
                {column.links.map((link) => (
                  <li key={link.name}>
                    <Typography
                      className="text-gray-400 hover:text-orange-500 hover:pl-2 duration-300 text-sm cursor-pointer transition-all"
                      {...(link.file
                        ? { component: "a", href: link.link, target: "_blank", rel: "noopener" }
                        : { component: NavLinkAdapter, to: link.link })}
                    >
                      {link.name}
                    </Typography>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Divider */}
      <Divider sx={{ borderColor: "rgba(255, 255, 255, 0.1)" }} />

      {/* Bottom Footer */}
      <div className="mx-auto w-full max-w-[1500px]" style={{ padding: "20px 24px" }}>
        <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          {/* Copyright */}
          <Typography className="text-gray-400 text-sm text-center md:text-left">
            © {new Date().getFullYear()} Africanshops. All rights reserved.
          </Typography>

          {/* Legal Links */}
          <div className="flex items-center space-x-6">
            <Link
              to="/terms"
              className="text-gray-400 hover:text-orange-500 text-sm transition-colors duration-300"
            >
              Terms
            </Link>
            <Link
              to="/privacy"
              className="text-gray-400 hover:text-orange-500 text-sm transition-colors duration-300"
            >
              Privacy Policy
            </Link>
            <Link
              to="/delete-account"
              className="text-gray-400 hover:text-orange-500 text-sm transition-colors duration-300"
            >
              Delete account
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default FooterAfricanshops;
