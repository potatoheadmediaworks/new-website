
/* =================================
   PMW TRACKING SYSTEM
   META PIXEL + MICROSOFT CLARITY
================================= */

const META_PIXEL_ID = "1306368621421882";
const CLARITY_ID = "zlmbkrj1om";

// META PIXEL
function loadMetaPixel() {
  if (window.metaPixelLoaded) return;

  !function(f,b,e,v,n,t,s) {
    if(f.fbq)return;
    n=f.fbq=function(){
      n.callMethod ?
      n.callMethod.apply(n,arguments) :
      n.queue.push(arguments)
    };
    if(!f._fbq)f._fbq=n;
    n.push=n;
    n.loaded=true;
    n.version='2.0';
    n.queue=[];
    t=b.createElement(e);
    t.async=true;
    t.src=v;
    s=b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t,s);
  }(
    window,document,'script',
    'https://connect.facebook.net/en_US/fbevents.js'
  );

  fbq('init', META_PIXEL_ID);
  window.metaPixelLoaded = true;
}

// MICROSOFT CLARITY
function loadClarity() {
  if (window.clarityLoaded) return;

  window.clarity = window.clarity || function() {
    (window.clarity.q = window.clarity.q || [])
      .push(arguments);
  };

  const script = document.createElement("script");
  script.async = true;
  script.src =
    "https://www.clarity.ms/tag/" + CLARITY_ID;

  document.head.appendChild(script);
  window.clarityLoaded = true;
}

// CONSENT
function enablePMWTracking({analytics, marketing}) {
  if (analytics) {
    loadClarity();
  }

  if (marketing) {
    loadMetaPixel();
  }

  if (typeof window.clarity === "function") {
    window.clarity("consentv2", {
      analytics_Storage: analytics ? "granted" : "denied",
      ad_Storage: marketing ? "granted" : "denied"
    });
  }
}

// META EVENTS
window.PMWTracking = {

  viewContent: (name) => {
    if (window.fbq) {
      fbq('track', 'ViewContent', {
        content_name: name
      });
    }
  },

  contact: () => {
    if (window.fbq) fbq('track', 'Contact');
  },

  lead: () => {
    if (window.fbq) fbq('track', 'Lead');
  },

  schedule: () => {
    if (window.fbq) fbq('track', 'Schedule');
  },

  purchase: (value) => {
    if (window.fbq) {
      fbq('track', 'Purchase', {
        value: Number(value),
        currency: 'INR'
      });
    }
  },

  identifyLead: (leadId) => {
    if (window.clarity) {
      window.clarity(
        'identify',
        leadId,
        undefined,
        undefined,
        'PMW Website Lead'
      );

      window.clarity('set', 'lead_id', leadId);
    }
  }
};
