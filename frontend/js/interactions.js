// Advanced UI Interactions and Animations

class UIInteractions {
    constructor() {
        this.isInitialized = false;
        this.scrollElements = [];
        this.observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };
    }

    async initialize() {
        try {
            // Initialize scroll animations
            this.initializeScrollAnimations();
            
            // Initialize hover effects
            this.initializeHoverEffects();
            
            // Initialize form interactions
            this.initializeFormInteractions();
            
            // Initialize button effects
            this.initializeButtonEffects();
            
            // Initialize navigation effects
            this.initializeNavigationEffects();
            
            // Initialize loading states
            this.initializeLoadingStates();
            
            // Initialize parallax effects
            this.initializeParallaxEffects();
            
            // Initialize ripple effects
            this.initializeRippleEffects();
            
            this.isInitialized = true;
            console.log('UI Interactions initialized successfully');
        } catch (error) {
            console.error('Failed to initialize UI interactions:', error);
        }
    }

    initializeScrollAnimations() {
        // Set up Intersection Observer for scroll animations
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                    
                    // Add specific animation classes based on data attribute
                    const animation = entry.target.dataset.animation || 'animate-fade-in-scale';
                    entry.target.classList.add(animation);
                }
            });
        }, this.observerOptions);

        // Observe elements with scroll-reveal class
        document.querySelectorAll('.scroll-reveal').forEach(element => {
            observer.observe(element);
            this.scrollElements.push(element);
        });
    }

    initializeHoverEffects() {
        // Enhanced hover effects for cards
        document.querySelectorAll('.interactive-card').forEach(card => {
            card.addEventListener('mouseenter', (e) => {
                this.createHoverEffect(e, card);
            });
            
            card.addEventListener('mouseleave', (e) => {
                this.removeHoverEffect(card);
            });
        });

        // Hover effects for buttons
        document.querySelectorAll('.btn-animated').forEach(button => {
            button.addEventListener('mouseenter', (e) => {
                this.createButtonHoverEffect(e, button);
            });
        });
    }

    initializeFormInteractions() {
        // Animated form labels
        document.querySelectorAll('.form-control-animated').forEach(input => {
            const label = input.nextElementSibling;
            if (label && label.classList.contains('form-label-animated')) {
                input.addEventListener('focus', () => {
                    label.classList.add('focused');
                });
                
                input.addEventListener('blur', () => {
                    if (!input.value) {
                        label.classList.remove('focused');
                    }
                });
                
                // Check initial state
                if (input.value) {
                    label.classList.add('focused');
                }
            }
        });

        // Form validation animations
        document.querySelectorAll('form').forEach(form => {
            form.addEventListener('submit', (e) => {
                this.animateFormSubmit(form, e);
            });
        });
    }

    initializeButtonEffects() {
        // Ripple effect for buttons
        document.querySelectorAll('.btn-ripple').forEach(button => {
            button.addEventListener('click', (e) => {
                this.createRipple(e, button);
            });
        });

        // Loading states for buttons
        document.querySelectorAll('.btn').forEach(button => {
            button.addEventListener('click', (e) => {
                if (button.dataset.loading !== 'false') {
                    this.showButtonLoading(button, e);
                }
            });
        });
    }

    initializeNavigationEffects() {
        // Navbar scroll effect
        const navbar = document.querySelector('.navbar-animated');
        if (navbar) {
            window.addEventListener('scroll', () => {
                if (window.scrollY > 50) {
                    navbar.classList.add('scrolled');
                } else {
                    navbar.classList.remove('scrolled');
                }
            });
        }

        // Smooth scroll for anchor links
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', (e) => {
                e.preventDefault();
                const target = document.querySelector(anchor.getAttribute('href'));
                if (target) {
                    this.smoothScrollTo(target);
                }
            });
        });
    }

    initializeLoadingStates() {
        // Skeleton loading animation
        document.querySelectorAll('[data-loading]').forEach(element => {
            const loadingType = element.dataset.loading;
            this.showLoadingState(element, loadingType);
        });
    }

    initializeParallaxEffects() {
        // Parallax scrolling
        window.addEventListener('scroll', () => {
            const scrolled = window.pageYOffset;
            
            document.querySelectorAll('.parallax-layer').forEach(layer => {
                const speed = layer.dataset.speed || 0.5;
                const yPos = -(scrolled * speed);
                layer.style.transform = `translateY(${yPos}px)`;
            });
        });
    }

    initializeRippleEffects() {
        // Material design ripple effect
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('ripple-enabled')) {
                this.createMaterialRipple(e);
            }
        });
    }

    createHoverEffect(event, element) {
        const rect = element.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        
        const ripple = document.createElement('div');
        ripple.className = 'hover-ripple';
        ripple.style.left = x + 'px';
        ripple.style.top = y + 'px';
        
        element.appendChild(ripple);
        
        setTimeout(() => {
            ripple.remove();
        }, 600);
    }

    removeHoverEffect(element) {
        const ripples = element.querySelectorAll('.hover-ripple');
        ripples.forEach(ripple => ripple.remove());
    }

    createButtonHoverEffect(event, button) {
        const rect = button.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        
        const effect = document.createElement('span');
        effect.className = 'button-hover-effect';
        effect.style.left = x + 'px';
        effect.style.top = y + 'px';
        
        button.appendChild(effect);
        
        setTimeout(() => {
            effect.remove();
        }, 600);
    }

    animateFormSubmit(form, event) {
        const submitButton = form.querySelector('button[type="submit"]');
        if (submitButton) {
            submitButton.classList.add('animate-pulse');
            submitButton.disabled = true;
            
            // Simulate form submission
            setTimeout(() => {
                submitButton.classList.remove('animate-pulse');
                submitButton.disabled = false;
                this.showNotification('Form submitted successfully!', 'success');
            }, 2000);
        }
    }

    createRipple(event, button) {
        const rect = button.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = event.clientX - rect.left - size / 2;
        const y = event.clientY - rect.top - size / 2;
        
        const ripple = document.createElement('span');
        ripple.className = 'ripple';
        ripple.style.width = ripple.style.height = size + 'px';
        ripple.style.left = x + 'px';
        ripple.style.top = y + 'px';
        
        button.appendChild(ripple);
        
        setTimeout(() => {
            ripple.remove();
        }, 600);
    }

    showButtonLoading(button, event) {
        // Prevent multiple clicks
        if (button.classList.contains('loading')) {
            event.preventDefault();
            return;
        }
        
        button.classList.add('loading');
        const originalText = button.innerHTML;
        button.innerHTML = '<span class="loading-spinner"></span> Loading...';
        button.disabled = true;
        
        // Simulate async action
        setTimeout(() => {
            button.classList.remove('loading');
            button.innerHTML = originalText;
            button.disabled = false;
        }, 2000);
    }

    showLoadingState(element, type) {
        switch (type) {
            case 'skeleton':
                element.classList.add('loading-skeleton');
                break;
            case 'spinner':
                element.innerHTML = '<div class="loading-spinner"></div>';
                break;
            case 'dots':
                element.innerHTML = '<span class="loading-dots">Loading</span>';
                break;
        }
    }

    hideLoadingState(element, originalContent) {
        element.classList.remove('loading-skeleton', 'loading-spinner', 'loading-dots');
        if (originalContent) {
            element.innerHTML = originalContent;
        }
    }

    createMaterialRipple(event) {
        const button = event.currentTarget;
        const rect = button.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = event.clientX - rect.left - size / 2;
        const y = event.clientY - rect.top - size / 2;
        
        const ripple = document.createElement('span');
        ripple.className = 'material-ripple';
        ripple.style.width = ripple.style.height = size + 'px';
        ripple.style.left = x + 'px';
        ripple.style.top = y + 'px';
        
        button.appendChild(ripple);
        
        setTimeout(() => {
            ripple.remove();
        }, 600);
    }

    smoothScrollTo(target) {
        const targetPosition = target.offsetTop - 80; // Account for fixed navbar
        const startPosition = window.pageYOffset;
        const distance = targetPosition - startPosition;
        const duration = 800;
        let start = null;
        
        const animation = (currentTime) => {
            if (start === null) start = currentTime;
            const timeElapsed = currentTime - start;
            const run = ease(timeElapsed, startPosition, distance, duration);
            window.scrollTo(0, run);
            if (timeElapsed < duration) requestAnimationFrame(animation);
        };
        
        const ease = (t, b, c, d) => {
            t /= d / 2;
            if (t < 1) return c / 2 * t * t + b;
            t--;
            return -c / 2 * (t * (t - 2) - 1) + b;
        };
        
        requestAnimationFrame(animation);
    }

    animateCounter(element, target, duration = 2000) {
        const start = 0;
        const increment = target / (duration / 16);
        let current = start;
        
        const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
                current = target;
                clearInterval(timer);
            }
            element.textContent = Math.floor(current).toLocaleString();
        }, 16);
    }

    animateChart(canvas, data) {
        const ctx = canvas.getContext('2d');
        let currentData = data.map(() => 0);
        const targetData = data;
        const duration = 1000;
        const startTime = Date.now();
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            currentData = currentData.map((value, index) => {
                return value + (targetData[index] - value) * this.easeOutQuad(progress);
            });
            
            // Update chart with currentData
            // This would integrate with your chart library
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };
        
        animate();
    }

    easeOutQuad(t) {
        return t * (2 - t);
    }

    createParticleEffect(x, y, count = 10) {
        for (let i = 0; i < count; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = x + 'px';
            particle.style.top = y + 'px';
            
            const angle = (Math.PI * 2 * i) / count;
            const velocity = 2 + Math.random() * 3;
            const lifetime = 1000 + Math.random() * 1000;
            
            particle.style.transform = `translate(${Math.cos(angle) * velocity}px, ${Math.sin(angle) * velocity}px)`;
            particle.style.opacity = '0';
            particle.style.transition = `all ${lifetime}ms ease-out`;
            
            document.body.appendChild(particle);
            
            setTimeout(() => {
                particle.style.transform = `translate(${Math.cos(angle) * velocity * 10}px, ${Math.sin(angle) * velocity * 10}px)`;
                particle.style.opacity = '1';
            }, 10);
            
            setTimeout(() => {
                particle.remove();
            }, lifetime);
        }
    }

    showNotification(message, type = 'info', duration = 5000) {
        const notification = document.createElement('div');
        notification.className = `notification notification-slide-in alert alert-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <span class="notification-message">${message}</span>
                <button class="notification-close" onclick="this.parentElement.parentElement.remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        // Auto remove
        setTimeout(() => {
            notification.classList.add('notification-slide-out');
            setTimeout(() => {
                if (notification.parentElement) {
                    notification.remove();
                }
            }, 500);
        }, duration);
    }

    createTypewriterEffect(element, text, speed = 50) {
        let index = 0;
        element.textContent = '';
        
        const type = () => {
            if (index < text.length) {
                element.textContent += text.charAt(index);
                index++;
                setTimeout(type, speed);
            }
        };
        
        type();
    }

    addPageTransition(fromPage, toPage) {
        fromPage.classList.add('page-transition-exit-active');
        toPage.classList.add('page-transition-enter');
        
        setTimeout(() => {
            fromPage.style.display = 'none';
            fromPage.classList.remove('page-transition-exit-active');
            
            toPage.style.display = 'block';
            toPage.classList.add('page-transition-enter-active');
            
            setTimeout(() => {
                toPage.classList.remove('page-transition-enter', 'page-transition-enter-active');
            }, 500);
        }, 500);
    }

    initStickyElements() {
        const stickyElements = document.querySelectorAll('[data-sticky]');
        
        window.addEventListener('scroll', () => {
            const scrollY = window.scrollY;
            
            stickyElements.forEach(element => {
                const stickyOffset = parseInt(element.dataset.sticky) || 0;
                
                if (scrollY > stickyOffset) {
                    element.classList.add('stuck');
                } else {
                    element.classList.remove('stuck');
                }
            });
        });
    }

    initLazyLoading() {
        const images = document.querySelectorAll('img[data-src]');
        
        const imageObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    img.src = img.dataset.src;
                    img.classList.add('loaded');
                    imageObserver.unobserve(img);
                }
            });
        });
        
        images.forEach(img => imageObserver.observe(img));
    }

    // Utility methods
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    throttle(func, limit) {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }

    // Public methods
    animateElement(element, animationClass, duration = 1000) {
        element.classList.add(animationClass);
        setTimeout(() => {
            element.classList.remove(animationClass);
        }, duration);
    }

    shakeElement(element) {
        element.classList.add('animate-shake');
        setTimeout(() => {
            element.classList.remove('animate-shake');
        }, 500);
    }

    pulseElement(element) {
        element.classList.add('animate-pulse');
        setTimeout(() => {
            element.classList.remove('animate-pulse');
        }, 2000);
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.uiInteractions = new UIInteractions();
    window.uiInteractions.initialize();
});

// Export for global access
window.UIInteractions = UIInteractions;
