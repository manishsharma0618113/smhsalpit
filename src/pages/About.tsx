import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { Settings } from 'lucide-react';
import defaultAboutImg from '../assets/images/regenerated_image_1778563820357.jpg';

const DEFAULT_ABOUT_IMAGE = defaultAboutImg;

export const About = () => {
  const { isAdmin } = useAuth();
  const [aboutImage, setAboutImage] = useState<string>(() => {
    try {
      return localStorage.getItem('st_merry_about_image') || DEFAULT_ABOUT_IMAGE;
    } catch {
      return DEFAULT_ABOUT_IMAGE;
    }
  });

  useEffect(() => {
    // Listen to settings/about document
    const unsubAbout = onSnapshot(doc(db, 'settings', 'about'), (docSnap) => {
      if (docSnap.exists() && docSnap.data().url) {
        const url = docSnap.data().url;
        setAboutImage(url);
        try {
          localStorage.setItem('st_merry_about_image', url);
        } catch (e) {
          console.warn("Could not cache about image:", e);
        }
      }
    }, (error) => {
      console.warn("About image snapshot error:", error);
    });

    // Also fallback check settings/site if settings/about is not yet set
    const unsubSite = onSnapshot(doc(db, 'settings', 'site'), (docSnap) => {
      if (docSnap.exists() && docSnap.data().aboutImage) {
        const url = docSnap.data().aboutImage;
        setAboutImage(url);
        try {
          localStorage.setItem('st_merry_about_image', url);
        } catch (e) {
          console.warn("Could not cache about image:", e);
        }
      }
    }, (error) => {
      console.warn("Site settings snapshot error:", error);
    });

    return () => {
      unsubAbout();
      unsubSite();
    };
  }, []);

  return (
    <div className="pt-32 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center mb-24">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
          >
            <h1 className="section-title mb-6">Nurturing Minds <span className="text-primary-orange">Since 2008</span></h1>
            <div className="space-y-6 text-gray-700 leading-relaxed mb-8">
              <p>
                Founded in 2008, St. Merry High School was established with a vision to provide quality education and create a bright future for every child in Bishnugarh and the surrounding communities. Since its inception, the school has remained committed to nurturing young minds through knowledge, discipline, creativity, and strong moral values.
              </p>
              <p>
                At our school, education is not limited to textbooks alone. We believe in a balanced and holistic approach to learning that combines academic excellence with artistic expression, physical fitness, leadership skills, and social responsibility. Our aim is to help students grow into confident, compassionate, and responsible individuals who are prepared to face the challenges of the modern world.
              </p>
              <p>
                With dedicated teachers, a supportive learning environment, and a focus on overall personality development, we encourage every student to discover their talents and achieve their full potential. We inspire our learners to dream big, work hard, and believe in themselves, because today’s students are tomorrow’s leaders.
              </p>
              <p className="font-bold text-primary-blue border-l-4 border-primary-orange pl-4 italic bg-orange-50/50 py-4 rounded-r-2xl">
                “Empowering young minds with knowledge, values, and confidence to build a brighter tomorrow.”
              </p>
            </div>
            <div className="grid grid-cols-2 gap-6 mb-8">
              <div className="bg-blue-50 p-6 rounded-2xl">
                <h4 className="text-4xl font-black text-primary-blue mb-1">18+</h4>
                <p className="text-sm font-bold text-gray-600 uppercase tracking-wider">Years of Legacy</p>
              </div>
              <div className="bg-orange-50 p-6 rounded-2xl">
                <h4 className="text-4xl font-black text-primary-orange mb-1">650+</h4>
                <p className="text-sm font-bold text-gray-600 uppercase tracking-wider">Current Students</p>
              </div>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            className="relative group"
          >
            <div className="absolute -top-6 -left-6 w-32 h-32 bg-primary-orange rounded-full opacity-10 blur-2xl animate-pulse"></div>
            
            <div className="relative rounded-[3rem] overflow-hidden shadow-2xl z-10">
              <img 
                src={aboutImage || DEFAULT_ABOUT_IMAGE} 
                alt="St. Merry High School Students and Campus" 
                className="w-full h-auto max-h-[550px] object-cover rounded-[3rem] transition-transform duration-700 group-hover:scale-105" 
                onError={(e) => {
                  e.currentTarget.src = DEFAULT_ABOUT_IMAGE;
                }}
              />
              
              {/* Admin quick change overlay */}
              {isAdmin && (
                <div className="absolute top-4 right-4 z-20">
                  <Link 
                    to="/admin/settings"
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-black/70 hover:bg-black text-white text-xs font-bold rounded-xl backdrop-blur-md transition-all shadow-lg border border-white/20"
                    title="Change About Page Image in Admin Settings"
                  >
                    <Settings size={13} className="text-primary-orange" />
                    Change Image
                  </Link>
                </div>
              )}
            </div>

            <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-primary-blue rounded-full opacity-10 blur-2xl animate-pulse"></div>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="glass-card text-center group hover:bg-primary-blue transition-colors duration-500">
            <h3 className="text-2xl font-bold text-primary-blue mb-4 group-hover:text-white">Our Vision</h3>
            <p className="text-gray-600 group-hover:text-blue-100">Our vision is to inspire academic excellence, strong values, confidence, responsibility, and success while creating positive contributors to society.</p>
          </div>
          <div className="glass-card text-center group hover:bg-primary-orange transition-colors duration-500">
            <h3 className="text-2xl font-bold text-primary-orange mb-4 group-hover:text-white">Our Mission</h3>
            <p className="text-gray-600 group-hover:text-orange-100">To provide a safe, disciplined, and stimulating environment that empowers students to reach their full potential.</p>
          </div>
          <div className="glass-card text-center group hover:bg-primary-green transition-colors duration-500">
            <h3 className="text-2xl font-bold text-primary-green mb-4 group-hover:text-white">Our Values</h3>
            <p className="text-gray-600 group-hover:text-green-100">Integrity, Respect, Excellence, and Inclusivity are the pillars of our institution.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

