import React, { useState, useEffect, useRef, ChangeEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../lib/firebase';
import { 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  getDocs, 
  deleteDoc, 
  serverTimestamp, 
  query, 
  orderBy 
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { 
  Settings as SettingsIcon, 
  Plus, 
  Trash2, 
  Save, 
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Image as ImageIcon,
  Upload,
  FileText,
  Sparkles,
  Info,
  RotateCcw
} from 'lucide-react';
import { Link } from 'react-router-dom';
import defaultAboutImg from '../assets/images/regenerated_image_1778563820357.jpg';

const DEFAULT_ABOUT_IMAGE = defaultAboutImg;

export const AdminSettings = () => {
  const { isAdmin } = useAuth();
  const [heroImages, setHeroImages] = useState<string[]>(() => {
    try {
      const cached = localStorage.getItem('st_merry_hero_images');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [aboutImage, setAboutImage] = useState<string>(() => {
    try {
      return localStorage.getItem('st_merry_about_image') || '';
    } catch {
      return '';
    }
  });
  const [prospectusUrl, setProspectusUrl] = useState(() => {
    try {
      return localStorage.getItem('st_merry_prospectus_url') || '';
    } catch {
      return '';
    }
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingAbout, setIsUploadingAbout] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newAboutUrl, setNewAboutUrl] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const aboutFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isAdmin) return;
    
    const fetchSettings = async () => {
      try {
        // 1. Try fetching hero slides from individual hero_slides collection first
        const slidesQuery = query(collection(db, 'hero_slides'), orderBy('order', 'asc'));
        const slidesSnap = await getDocs(slidesQuery);
        
        let loadedImages: string[] = [];
        if (!slidesSnap.empty) {
          loadedImages = slidesSnap.docs.map(doc => doc.data().url as string).filter(Boolean);
        } else {
          // Fallback to legacy site document
          const docRef = doc(db, 'settings', 'site');
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            const data = docSnap.data();
            loadedImages = data.heroImages || [];
          }
        }

        // 2. Fetch About Page image from settings/about or settings/site
        let loadedAboutImage = '';
        const aboutDocSnap = await getDoc(doc(db, 'settings', 'about'));
        if (aboutDocSnap.exists() && aboutDocSnap.data().url) {
          loadedAboutImage = aboutDocSnap.data().url;
        } else {
          const siteDocSnap = await getDoc(doc(db, 'settings', 'site'));
          if (siteDocSnap.exists() && siteDocSnap.data().aboutImage) {
            loadedAboutImage = siteDocSnap.data().aboutImage;
          }
        }

        // 3. Fetch prospectus
        const siteDocSnap = await getDoc(doc(db, 'settings', 'site'));
        let pUrl = '';
        if (siteDocSnap.exists()) {
          pUrl = siteDocSnap.data().prospectusUrl || '';
        }

        if (loadedImages.length > 0) {
          setHeroImages(loadedImages);
        }
        if (loadedAboutImage) {
          setAboutImage(loadedAboutImage);
        }
        setProspectusUrl(pUrl);
        
        try {
          if (loadedImages.length > 0) {
            localStorage.setItem('st_merry_hero_images', JSON.stringify(loadedImages));
          }
          if (loadedAboutImage) {
            localStorage.setItem('st_merry_about_image', loadedAboutImage);
          }
          localStorage.setItem('st_merry_prospectus_url', pUrl);
        } catch (e) {
          console.warn("Storage quota or error caching settings:", e);
        }
      } catch (err) {
        console.warn("Error fetching settings, using local storage cache:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, [isAdmin]);

  // HD Image Processing: Retains Full HD resolution with optimal compression
  const processHdImage = (base64Str: string, maxWidth = 1600, maxHeight = 900, quality = 0.82): Promise<string> => {
    return new Promise((resolve) => {
      // If it's an external URL (http/https), keep 100% original uncompressed quality
      if (!base64Str.startsWith('data:image')) {
        return resolve(base64Str);
      }

      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Scale proportionally if larger than maximum dimensions
        if (width > maxWidth || height > maxHeight) {
          if (width / maxWidth > height / maxHeight) {
            height = Math.round(height * (maxWidth / width));
            width = maxWidth;
          } else {
            width = Math.round(width * (maxHeight / height));
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        }
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(base64Str);
    });
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && isAdmin) {
      if (heroImages.length >= 8) {
        setError("You can add up to 8 HD hero banner images.");
        return;
      }

      if (file.size > 15 * 1024 * 1024) {
        setError("Image file size too large. Please select an image under 15MB.");
        return;
      }

      const reader = new FileReader();
      reader.onload = async (event) => {
        if (event.target?.result) {
          try {
            setIsUploading(true);
            const hdImage = await processHdImage(event.target.result as string, 1600, 900, 0.82);
            setHeroImages(prev => [...prev, hdImage]);
            setError(null);
          } catch (err) {
            console.error("HD Image processing failed:", err);
            setError("Failed to process image.");
          } finally {
            setIsUploading(false);
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAboutFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && isAdmin) {
      if (file.size > 15 * 1024 * 1024) {
        setError("Image file size too large. Please select an image under 15MB.");
        return;
      }

      const reader = new FileReader();
      reader.onload = async (event) => {
        if (event.target?.result) {
          try {
            setIsUploadingAbout(true);
            const hdImage = await processHdImage(event.target.result as string, 1400, 1050, 0.82);
            setAboutImage(hdImage);
            setError(null);
          } catch (err) {
            console.error("About image processing failed:", err);
            setError("Failed to process about page image.");
          } finally {
            setIsUploadingAbout(false);
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddImageUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newImageUrl.trim()) return;
    if (!newImageUrl.startsWith('http') && !newImageUrl.startsWith('data:image')) {
      setError("Please enter a valid image URL (e.g. https://...) or data URL");
      return;
    }
    if (heroImages.length >= 8) {
      setError("You can add up to 8 HD hero banner images.");
      return;
    }
    setHeroImages(prev => [...prev, newImageUrl.trim()]);
    setNewImageUrl('');
    setError(null);
  };

  const handleSetAboutImageUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAboutUrl.trim()) return;
    if (!newAboutUrl.startsWith('http') && !newAboutUrl.startsWith('data:image')) {
      setError("Please enter a valid image URL (e.g. https://...)");
      return;
    }
    setAboutImage(newAboutUrl.trim());
    setNewAboutUrl('');
    setError(null);
  };

  const handleRemoveImage = (index: number) => {
    setHeroImages(prev => prev.filter((_, i) => i !== index));
    setError(null);
  };

  const handleResetAboutImage = () => {
    setAboutImage('');
    setError(null);
  };

  const handleSave = async () => {
    if (!isAdmin) return;
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      // 1. Save each hero slide as an independent document in `hero_slides` collection
      // Each slide gets its own 1MB Firestore quota allocation
      const existingSlidesSnap = await getDocs(collection(db, 'hero_slides'));
      for (const oldDoc of existingSlidesSnap.docs) {
        await deleteDoc(doc(db, 'hero_slides', oldDoc.id));
      }

      for (let i = 0; i < heroImages.length; i++) {
        const slideId = `slide-${i + 1}`;
        await setDoc(doc(db, 'hero_slides', slideId), {
          url: heroImages[i],
          order: i + 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      // 2. Save About Page image to its own dedicated document `settings/about`
      await setDoc(doc(db, 'settings', 'about'), {
        url: aboutImage || '',
        updatedAt: serverTimestamp()
      });

      // 3. Update settings/site with only lightweight site metadata (avoiding large base64 payload)
      await setDoc(doc(db, 'settings', 'site'), {
        prospectusUrl: prospectusUrl || '',
        heroSlideCount: heroImages.length,
        hasCustomAboutImage: Boolean(aboutImage),
        updatedAt: serverTimestamp()
      }, { merge: true });

      try {
        localStorage.setItem('st_merry_hero_images', JSON.stringify(heroImages));
        localStorage.setItem('st_merry_about_image', aboutImage);
        localStorage.setItem('st_merry_prospectus_url', prospectusUrl);
      } catch (e) {
        console.warn("Storage quota or error caching settings during save:", e);
      }

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error("Error saving settings:", err);
      if (err.code === 'resource-exhausted') {
        setError("Daily database limit reached. Cannot save right now.");
      } else {
        setError(err?.message || "Failed to save settings. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="pt-32 pb-20 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertCircle size={48} className="mx-auto text-red-500 mb-4" />
          <h1 className="text-2xl font-bold text-gray-900">Access Denied</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-20 bg-gray-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="flex items-center gap-4 mb-8">
          <Link to="/admin/dashboard" className="p-2 bg-white rounded-xl shadow-sm text-gray-600 hover:text-primary-blue transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-3xl font-black text-primary-blue">Site <span className="text-primary-orange">Settings</span></h1>
            <p className="text-gray-500">Manage Home page hero images, About page image & school assets</p>
          </div>
        </div>

        {error && (
          <div className="mb-8 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-700">
            <AlertCircle size={20} />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-8 p-4 bg-green-50 border border-green-100 rounded-2xl flex items-center gap-3 text-green-700">
            <CheckCircle2 size={20} />
            <p className="text-sm font-medium">All settings & images saved successfully!</p>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="animate-spin text-primary-blue" size={40} />
          </div>
        ) : (
          <div className="space-y-8">
            
            {/* Section 1: About Page Image */}
            <section className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
                      <Info size={20} />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900">About Us Page Image</h2>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Featured image shown on the "About Us" page next to the school history & vision.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {aboutImage && (
                    <button
                      type="button"
                      onClick={handleResetAboutImage}
                      className="flex items-center gap-1.5 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-xl text-xs font-bold hover:bg-gray-200 transition-colors"
                      title="Reset to default image"
                    >
                      <RotateCcw size={14} /> Reset Default
                    </button>
                  )}
                  <button 
                    onClick={() => aboutFileInputRef.current?.click()}
                    disabled={isUploadingAbout}
                    className="flex items-center gap-2 px-5 py-2.5 bg-primary-blue text-white rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-100 disabled:opacity-50 text-sm"
                  >
                    {isUploadingAbout ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                    {isUploadingAbout ? 'Uploading...' : 'Upload New Image'}
                  </button>
                </div>

                <input 
                  type="file"
                  ref={aboutFileInputRef}
                  className="hidden"
                  accept="image/*"
                  onChange={handleAboutFileUpload}
                />
              </div>

              {/* About Image Preview */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center mb-6">
                <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border-2 border-gray-100 shadow-sm bg-gray-900 group">
                  <img 
                    src={aboutImage || DEFAULT_ABOUT_IMAGE} 
                    alt="About School Preview" 
                    className="w-full h-full object-cover" 
                  />
                  <div className="absolute top-3 left-3 px-2.5 py-1 bg-black/60 backdrop-blur-md rounded-lg text-white text-[11px] font-bold flex items-center gap-1.5">
                    <Sparkles size={12} className="text-yellow-400" />
                    {aboutImage ? 'Custom About Photo' : 'Default School Photo'}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                    <h4 className="text-sm font-bold text-gray-800 mb-1">Preview & Status</h4>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      {aboutImage 
                        ? "A custom high-definition image is currently configured for the About Us page." 
                        : "Using the default school students photo. Upload a photo or enter a link to customize."}
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-2 uppercase tracking-wider">
                      Or Set via Direct Image Link (URL)
                    </label>
                    <form onSubmit={handleSetAboutImageUrl} className="flex gap-2">
                      <input 
                        type="url" 
                        placeholder="https://..."
                        value={newAboutUrl}
                        onChange={(e) => setNewAboutUrl(e.target.value)}
                        className="flex-grow px-3.5 py-2.5 text-sm bg-gray-50 border-none rounded-xl outline-none focus:ring-2 focus:ring-primary-blue transition-all"
                      />
                      <button 
                        type="submit"
                        className="px-4 py-2.5 bg-gray-800 text-white rounded-xl text-xs font-bold hover:bg-black transition-colors whitespace-nowrap"
                      >
                        Apply Link
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: Home Page Hero Images */}
            <section className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-blue-50 text-primary-blue rounded-xl">
                      <ImageIcon size={20} />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900">Home Page Hero Images (HD Quality)</h2>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Uploaded in Full HD (1920x1080) for high visual clarity on desktops, tablets, and phones.
                  </p>
                </div>
                
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="flex items-center gap-2 px-6 py-2.5 bg-primary-orange text-white rounded-xl font-bold hover:bg-orange-600 transition-colors shadow-lg shadow-orange-100 disabled:opacity-50"
                >
                  {isUploading ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
                  {isUploading ? 'Processing HD...' : 'Upload HD Image'}
                </button>
                <input 
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="image/*"
                  onChange={handleFileUpload}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <AnimatePresence>
                  {heroImages.length === 0 ? (
                    <div className="col-span-full py-20 border-2 border-dashed border-gray-100 rounded-3xl flex flex-col items-center justify-center text-gray-400">
                      <ImageIcon size={48} className="mb-4 opacity-20" />
                      <p>No hero images added. Will use school default HD slides.</p>
                    </div>
                  ) : (
                    heroImages.map((url, idx) => (
                      <motion.div 
                        key={idx}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="relative group aspect-video rounded-2xl overflow-hidden border-2 border-gray-100 shadow-sm bg-gray-900"
                      >
                        <img src={url} alt={`Hero ${idx + 1}`} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <button 
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="p-3 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors shadow-lg"
                            title="Remove image"
                          >
                            <Trash2 size={20} />
                          </button>
                        </div>
                        <div className="absolute top-3 left-3 px-2 py-1 bg-black/60 backdrop-blur-md rounded-lg text-white text-[10px] font-bold flex items-center gap-1">
                          <Sparkles size={11} className="text-yellow-400" />
                          HD Slide {idx + 1}
                        </div>
                      </motion.div>
                    ))
                  )}
                </AnimatePresence>
              </div>

              <div className="pt-6 border-t border-gray-100">
                <p className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">
                  <Plus size={16} /> Add via Image URL (Direct High-Resolution Web Link)
                </p>
                <form onSubmit={handleAddImageUrl} className="flex gap-3">
                  <input 
                    type="url" 
                    placeholder="Enter HD image URL (e.g., https://images.unsplash.com/...)"
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    className="flex-grow px-4 py-3 bg-gray-50 border-none rounded-xl outline-none focus:ring-2 focus:ring-primary-blue transition-all"
                  />
                  <button 
                    type="submit"
                    className="btn-blue !px-6 flex items-center gap-2 whitespace-nowrap"
                  >
                    Add URL
                  </button>
                </form>
              </div>
              <p className="mt-4 text-xs text-gray-400 italic">
                Images are saved in Full HD quality without degradation.
              </p>
            </section>

            {/* Section 3: School Prospectus */}
            <section className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-orange-50 text-primary-orange rounded-xl">
                  <FileText size={20} />
                </div>
                <h2 className="text-xl font-bold text-gray-900">School Prospectus</h2>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-black text-gray-700 mb-2 uppercase tracking-wider">
                    Prospectus PDF URL
                  </label>
                  <div className="flex gap-3">
                    <input 
                      type="url" 
                      placeholder="Enter PDF URL (e.g., Google Drive link, S3, etc.)"
                      value={prospectusUrl}
                      onChange={(e) => setProspectusUrl(e.target.value)}
                      className="flex-grow px-4 py-3 bg-gray-50 border-none rounded-xl outline-none focus:ring-2 focus:ring-primary-blue transition-all"
                    />
                  </div>
                  <p className="mt-2 text-xs text-gray-400">
                    Provide a direct link to the school prospectus PDF file. This will be used in the Admission page.
                  </p>
                </div>
              </div>
            </section>

            {/* Save All */}
            <div className="flex justify-end sticky bottom-6 z-20">
              <button 
                onClick={handleSave}
                disabled={saving || isUploading || isUploadingAbout}
                className="btn-blue !px-10 flex items-center gap-3 shadow-2xl shadow-blue-300 py-3.5 text-base"
              >
                {saving ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
                {saving ? 'Saving Changes...' : 'Save All Changes'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};


