import React, { useState } from 'react';
import { ArrowRight, Check, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { IMG_HERO_CAMPAIGN, formatPKR } from '../data/seedData';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { SafeImage } from '../components/SafeImage';

const WHY_CHOOSE_ITEMS = [
  {
    title: 'Comfortable Shoes',
    text: 'Soft soles and breathable uppers made for walking, running and daily use.',
  },
  {
    title: 'Stylish Designs',
    text: 'Modern looks and clean colors that match your everyday outfits.',
  },
  {
    title: 'Affordable Prices',
    text: 'Clear prices in Pakistani Rupees with regular sale discounts.',
  },
  {
    title: 'Easy Online Ordering',
    text: 'Add your size to the cart and place your order in a few simple steps.',
  },
  {
    title: 'Delivery Across Pakistan',
    text: 'Fast courier delivery with cash on delivery to your doorstep.',
  },
  {
    title: 'Customer Support',
    text: 'Helpful WhatsApp support for sizing questions and easy exchanges.',
  },
];

export const AboutPage: React.FC = () => {
  const { settings, navigate } = useStore();
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-10 pb-16">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-stretch">
        <div className="flex flex-col justify-center">
          <p className="text-xs font-semibold text-[#C084FC]">Step into the Future.</p>
          <h1 className="mt-2 font-display text-3xl sm:text-5xl font-bold text-[#F8F7FF] leading-tight">
            About AURA into the Future
          </h1>
          <div className="mt-5 space-y-4 text-base text-[#C8BFEF] leading-relaxed">
            <p>
              Welcome to AURA into the Future, your online shoe store for comfort, style and everyday use.
            </p>
            <p>
              We offer running and sports shoes for men, women and kids. Our goal is to make it easy for customers to find comfortable shoes at affordable prices.
            </p>
            <p>
              From daily walks to running and sports, explore our collection and find the right pair for your needs.
            </p>
            <p>
              We offer convenient online ordering, delivery across Pakistan and easy WhatsApp support.
            </p>
            <p>
              Our goal is to provide a simple and enjoyable shopping experience.
            </p>
          </div>
          <div className="mt-8">
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="h-12 px-7 bg-blue-purple hover:opacity-95 text-white text-sm font-semibold rounded-sm inline-flex items-center gap-2 transition-opacity cursor-pointer"
            >
              <span>Explore Our Shoes</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="aspect-[16/10] lg:aspect-auto lg:h-full bg-blue-purple rounded-sm overflow-hidden">
          <SafeImage src={IMG_HERO_CAMPAIGN} alt={`${settings.storeName} running shoes`} />
        </div>
      </div>

      {/* Why Choose AURA? */}
      <div className="mt-20 pt-14 border-t border-[#352A68]">
        <div className="max-w-xl mb-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F8F7FF]">
            Why Choose AURA?
          </h2>
          <p className="mt-1 text-sm text-[#C8BFEF]">
            Comfort, Style and Performance in Every Step.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {WHY_CHOOSE_ITEMS.map((item) => (
            <div
              key={item.title}
              className="p-5 bg-[#171135]/85 border border-[#352A68] rounded-sm flex items-start gap-3"
            >
              <span className="w-7 h-7 rounded-full bg-[#1C153E] text-[#C084FC] flex items-center justify-center shrink-0 mt-0.5">
                <Check className="w-4 h-4" />
              </span>
              <div>
                <h3 className="font-display text-base font-semibold text-[#F8F7FF]">
                  {item.title}
                </h3>
                <p className="mt-1 text-sm text-[#C8BFEF] leading-relaxed">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { settings, whatsappNumber, showToast } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) {
      showToast('Please enter your name and message.', 'error');
      return;
    }
    const text = `INQUIRY - ${settings.storeName}\nName: ${name.trim()}\nPhone: ${phone.trim() || 'Not provided'}\nMessage: ${message.trim()}`;
    const anchor = document.createElement('a');
    anchor.href = buildWhatsAppUrl(whatsappNumber, text);
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    showToast('Opening WhatsApp with your message');
    setName('');
    setPhone('');
    setMessage('');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-10 pb-16">
      <div className="pb-8 border-b border-[#352A68]">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8F7FF]">
          Contact Us
        </h1>
        <p className="text-sm text-[#C8BFEF] mt-1">
          Questions about sizes, prices, or your order? Send us a message anytime.
        </p>
      </div>

      <div className="pt-10 grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="space-y-6">
          <div className="flex items-start gap-3.5">
            <MapPin className="w-5 h-5 text-[#C084FC] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#F8F7FF]">Store Address</h2>
              <p className="text-sm text-[#C8BFEF] mt-1">{settings.storeAddress}</p>
            </div>
          </div>
          <div className="flex items-start gap-3.5">
            <Phone className="w-5 h-5 text-[#C084FC] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#F8F7FF]">Phone & WhatsApp</h2>
              <p className="text-sm text-[#C8BFEF] mt-1">{settings.supportPhone}</p>
            </div>
          </div>
          <div className="flex items-start gap-3.5">
            <Mail className="w-5 h-5 text-[#C084FC] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#F8F7FF]">Email</h2>
              <p className="text-sm text-[#C8BFEF] mt-1">{settings.supportEmail}</p>
            </div>
          </div>
          <div className="pt-2">
            <a
              href={buildWhatsAppUrl(
                whatsappNumber,
                `Assalam-o-Alaikum! I have a question about ${settings.storeName} shoes.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 px-6 bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold rounded-sm inline-flex items-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Support
            </a>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="bg-[#1C153E] p-6 sm:p-8 rounded-sm space-y-4">
          <h2 className="font-display text-xl font-bold text-[#F8F7FF]">Send a Message</h2>
          <div>
            <label htmlFor="contact-name" className="block text-xs font-semibold text-[#F8F7FF] mb-1">
              Full Name *
            </label>
            <input
              id="contact-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 px-3.5 text-sm bg-[#161133] border border-[#453880] rounded-sm outline-none focus:border-[#A855F7]"
            />
          </div>
          <div>
            <label htmlFor="contact-phone" className="block text-xs font-semibold text-[#F8F7FF] mb-1">
              Phone Number
            </label>
            <input
              id="contact-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-11 px-3.5 text-sm bg-[#161133] border border-[#453880] rounded-sm outline-none focus:border-[#A855F7]"
            />
          </div>
          <div>
            <label htmlFor="contact-msg" className="block text-xs font-semibold text-[#F8F7FF] mb-1">
              Message *
            </label>
            <textarea
              id="contact-msg"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask about available shoes, sizes, or delivery..."
              className="w-full p-3.5 text-sm bg-[#161133] border border-[#453880] rounded-sm outline-none focus:border-[#A855F7] resize-none"
            />
          </div>
          <button
            type="submit"
            className="w-full h-11 bg-blue-purple hover:bg-[#7C3AED] text-white text-sm font-semibold rounded-sm transition-colors cursor-pointer"
          >
            Send on WhatsApp
          </button>
        </form>
      </div>
    </div>
  );
};

export const SizeGuidePage: React.FC = () => {
  const { navigate } = useStore();
  const rows = [
    ['EU 36', '22.5 cm', 'UK 3.5'],
    ['EU 37', '23.5 cm', 'UK 4.5'],
    ['EU 38', '24.0 cm', 'UK 5'],
    ['EU 39', '24.5 cm', 'UK 6'],
    ['EU 40', '25.5 cm', 'UK 6.5'],
    ['EU 41', '26.0 cm', 'UK 7.5'],
    ['EU 42', '26.5 cm', 'UK 8'],
    ['EU 43', '27.5 cm', 'UK 9'],
    ['EU 44', '28.0 cm', 'UK 9.5'],
    ['EU 45', '29.0 cm', 'UK 10.5'],
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 pb-20">
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8F7FF]">
        Size Guide
      </h1>
      <p className="text-sm text-[#C8BFEF] mt-2 pb-6 border-b border-[#352A68]">
        Use this simple chart to find the right shoe size before you order.
      </p>

      <p className="mt-6 text-sm text-[#C8BFEF] leading-relaxed">
        Place your foot on a sheet of paper, mark your heel and longest toe, and measure the length in centimeters. If you are between two sizes, pick the bigger size for extra comfort.
      </p>

      <div className="mt-6 overflow-x-auto border border-[#352A68] rounded-sm bg-[#161133]">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#1C153E] text-xs font-semibold text-[#F8F7FF] border-b border-[#352A68]">
            <tr>
              <th className="py-3 px-4">EU Size</th>
              <th className="py-3 px-4">Foot Length</th>
              <th className="py-3 px-4">UK Size</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2A2054]">
            {rows.map(([eu, cm, uk]) => (
              <tr key={eu}>
                <td className="py-2.5 px-4 font-semibold text-[#F8F7FF] tabular-nums">{eu}</td>
                <td className="py-2.5 px-4 text-[#C8BFEF] tabular-nums">{cm}</td>
                <td className="py-2.5 px-4 text-[#C8BFEF] tabular-nums">{uk}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button
        type="button"
        onClick={() => navigate('/shop')}
        className="mt-8 h-11 px-6 bg-blue-purple text-white text-sm font-semibold rounded-sm cursor-pointer"
      >
        Explore Our Shoes
      </button>
    </div>
  );
};

export const FaqsPage: React.FC = () => {
  const { settings } = useStore();
  const faqs = [
    {
      q: 'How can I place an order?',
      a: 'Choose your shoe size and color, click Add to Cart or Buy Now, enter your delivery details on the checkout page, and click Place Order on WhatsApp.',
    },
    {
      q: 'Do you offer Cash on Delivery?',
      a: 'Yes! Cash on Delivery is available across Pakistan. You can pay when you receive your order.',
    },
    {
      q: 'How much are the delivery charges?',
      a: `Delivery charges are ${formatPKR(settings.deliveryCharge)} across Pakistan. Delivery is FREE on orders above ${formatPKR(settings.freeDeliveryThreshold)}.`,
    },
    {
      q: 'How long does delivery take?',
      a: settings.cityDispatchTime,
    },
    {
      q: 'Can I exchange my size if it does not fit?',
      a: `Yes, you can exchange your size within ${settings.returnWindowDays} days as long as the shoes are unused and in the original box.`,
    },
    {
      q: 'How can I check my order status?',
      a: 'Simply message us on WhatsApp with your order reference number and our team will share an update.',
    },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 pb-20">
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8F7FF]">
        FAQs
      </h1>
      <p className="text-sm text-[#C8BFEF] mt-2 pb-8 border-b border-[#352A68]">
        Quick answers to common questions about ordering from {settings.storeName}.
      </p>

      <div className="mt-8 space-y-6">
        {faqs.map((item) => (
          <div key={item.q} className="pb-6 border-b border-[#2A2054]">
            <h2 className="font-display text-lg font-semibold text-[#F8F7FF]">
              {item.q}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#C8BFEF] leading-relaxed">
              {item.a}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const PolicyPage: React.FC<{ type: 'shipping' | 'return' | 'privacy' }> = ({ type }) => {
  const { settings } = useStore();

  const content = {
    shipping: {
      title: 'Shipping Policy',
      updated: 'Delivery across Pakistan',
      sections: [
        {
          heading: 'Delivery Charges',
          body: `Delivery charges are ${formatPKR(settings.deliveryCharge)} across Pakistan. Orders of ${formatPKR(settings.freeDeliveryThreshold)} or more get FREE delivery.`,
        },
        {
          heading: 'Delivery Time',
          body: `${settings.cityDispatchTime}. Orders confirmed before 3:00 PM are usually sent out the same working day.`,
        },
        {
          heading: 'Cash on Delivery',
          body: 'You can pay in cash when you receive your order. Please keep your phone active on delivery day so the rider can contact you easily.',
        },
      ],
    },
    return: {
      title: 'Return & Exchange Policy',
      updated: `Easy exchange within ${settings.returnWindowDays} days`,
      sections: [
        {
          heading: 'Size Exchange',
          body: `If your shoes are too small or too big, message us on WhatsApp within ${settings.returnWindowDays} days of delivery. Keep the shoes unworn, clean and in the original box for an easy exchange.`,
        },
        {
          heading: 'Wrong or Damaged Item',
          body: 'If you receive the wrong size, color, or a damaged pair, send us a photo on WhatsApp within 48 hours and we will replace it for you.',
        },
        {
          heading: 'Conditions',
          body: 'Used shoes, dirty soles, or shoes without the original box cannot be exchanged or returned.',
        },
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      updated: `How ${settings.storeName} handles your information`,
      sections: [
        {
          heading: 'Your Order Details',
          body: `Your name, phone number, city, address, cart and wishlist are saved in your browser to make shopping faster. When you place an order, your details go into a WhatsApp message that you send directly to ${settings.storeName}.`,
        },
        {
          heading: 'AURA Shopping Assistant',
          body: 'Messages in the assistant help answer your questions about shoes, sizes and delivery. Chat history is saved in your browser and can be cleared anytime using the delete icon.',
        },
        {
          heading: 'Contact Us',
          body: `If you have any questions about your information, email us at ${settings.supportEmail}.`,
        },
      ],
    },
  }[type];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 pb-20">
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8F7FF]">
        {content.title}
      </h1>
      <p className="text-sm text-[#C8BFEF] mt-2 pb-8 border-b border-[#352A68]">
        {content.updated}
      </p>

      <div className="mt-8 space-y-8">
        {content.sections.map((sec) => (
          <section key={sec.heading}>
            <h2 className="font-display text-xl font-semibold text-[#F8F7FF]">
              {sec.heading}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#C8BFEF] leading-relaxed">
              {sec.body}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
};

export const NotFoundPage: React.FC = () => {
  const { navigate } = useStore();
  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-28 text-center">
      <p className="font-mono text-sm font-semibold text-[#C084FC] tabular-nums">404</p>
      <h1 className="mt-2 font-display text-4xl font-bold text-[#F8F7FF]">
        Page not found
      </h1>
      <p className="mt-3 text-sm sm:text-base text-[#C8BFEF]">
        Sorry, this page does not exist or may have moved.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="h-11 px-6 bg-blue-purple hover:bg-[#7C3AED] text-white text-sm font-semibold rounded-sm transition-colors cursor-pointer"
        >
          Back to Home
        </button>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="h-11 px-6 border border-[#A855F7] text-[#F8F7FF] hover:bg-[#271E54] text-sm font-semibold rounded-sm transition-colors cursor-pointer"
        >
          Explore Our Shoes
        </button>
      </div>
    </div>
  );
};
