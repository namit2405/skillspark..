// Certificate Generation and Management System
// ==========================================

// Certificate configuration
const CERTIFICATE_CONFIG = {
    baseUrl: window.location.origin,
    templateUrl: 'certificate.html',
    defaultGrade: 'Passed',
    institutionName: 'SkillSpark Academy',
    signatures: {
        instructor: 'Dr. Sarah Johnson',
        director: 'Prof. Michael Chen',
        institution: 'SkillSpark Academy'
    }
};

// Certificate validation and generation class
class CertificateManager {
    constructor() {
        this.apiBaseUrl = API_BASE_URL || 'http://127.0.0.1:8000/api';
    }

    // Generate a unique certificate ID
    generateCertificateId(userId, courseId) {
        const timestamp = Date.now();
        const userCode = userId.toString().padStart(4, '0');
        const courseCode = courseId.toString().padStart(3, '0');
        return `CERT-${userCode}-${courseCode}-${timestamp.toString().slice(-6)}`;
    }

    // Validate course completion status
    async validateCourseCompletion(courseId, userId = null) {
        try {
            if (!isAuthenticated() && !userId) {
                throw new Error('User authentication required for certificate validation');
            }

            // Get user's enrollment data
            const enrollments = await API.enrollments.getAll();
            const enrollment = enrollments.find(e => e.course.id == courseId);
            
            if (!enrollment) {
                throw new Error('User is not enrolled in this course');
            }

            if (!enrollment.completed) {
                throw new Error('Course has not been completed yet');
            }

            // Get progress data to verify completion
            const progressData = await API.progress.getAll();
            const progress = progressData.find(p => p.course == courseId);

            return {
                isValid: true,
                enrollment: enrollment,
                progress: progress,
                completionDate: enrollment.completed_at || new Date().toISOString()
            };

        } catch (error) {
            console.error('Certificate validation error:', error);
            return {
                isValid: false,
                error: error.message
            };
        }
    }

    // Get certificate data for a completed course
    async getCertificateData(courseId) {
        try {
            const userData = JSON.parse(localStorage.getItem('userData') || '{}');
            const userProfile = await API.users.getProfile();
            
            const validation = await this.validateCourseCompletion(courseId);
            
            if (!validation.isValid) {
                throw new Error(validation.error);
            }

            const course = validation.enrollment.course;
            const completionDate = new Date(validation.completionDate).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });

            // Calculate grade based on progress (could be enhanced with quiz scores)
            let grade = 'Passed';
            if (validation.progress && validation.progress.percentage >= 90) {
                grade = 'Excellent';
            } else if (validation.progress && validation.progress.percentage >= 80) {
                grade = 'Good';
            }

            return {
                studentName: userProfile.display_name || userProfile.username || userData.username || 'Student',
                courseName: course.name,
                completionDate: completionDate,
                courseDuration: course.duration || '8 hours',
                courseGrade: grade,
                certificateId: this.generateCertificateId(userProfile.id, courseId),
                courseDescription: course.description,
                courseCategory: course.category ? course.category.name : 'General',
                institutionName: CERTIFICATE_CONFIG.institutionName,
                issuedDate: new Date().toLocaleDateString('en-US'),
                studentId: userProfile.id,
                courseId: courseId
            };

        } catch (error) {
            console.error('Error getting certificate data:', error);
            throw error;
        }
    }

    // Generate certificate URL with parameters
    generateCertificateUrl(certificateData) {
        const params = new URLSearchParams({
            studentName: encodeURIComponent(certificateData.studentName),
            courseName: encodeURIComponent(certificateData.courseName),
            completionDate: encodeURIComponent(certificateData.completionDate),
            duration: encodeURIComponent(certificateData.courseDuration),
            grade: encodeURIComponent(certificateData.courseGrade),
            certificateId: encodeURIComponent(certificateData.certificateId)
        });

        return `${CERTIFICATE_CONFIG.baseUrl}/${CERTIFICATE_CONFIG.templateUrl}?${params.toString()}`;
    }

    // Open certificate in new window/tab
    async viewCertificate(courseId) {
        try {
            const certificateData = await this.getCertificateData(courseId);
            const certificateUrl = this.generateCertificateUrl(certificateData);
            
            // Open in new window
            const certificateWindow = window.open(
                certificateUrl, 
                'certificate', 
                'width=900,height=700,scrollbars=yes,resizable=yes'
            );
            
            if (!certificateWindow) {
                throw new Error('Pop-up blocked. Please allow pop-ups for this site.');
            }

            return certificateWindow;

        } catch (error) {
            console.error('Error viewing certificate:', error);
            throw error;
        }
    }

    // Download certificate as PDF using the template
    async downloadCertificate(courseId) {
        try {
            const certificateData = await this.getCertificateData(courseId);
            
            // Use the most reliable method: window.print()
            return this.openPrintableCertificate(certificateData);

        } catch (error) {
            console.error('Error downloading certificate:', error);
            throw error;
        }
    }

    // Open printable certificate in new window (most reliable method)
    openPrintableCertificate(certificateData) {
        try {
            // Create URL with certificate data (single encoding to prevent double-encoding)
            const params = new URLSearchParams({
                studentName: certificateData.studentName,
                courseName: certificateData.courseName,
                completionDate: certificateData.completionDate,
                duration: certificateData.courseDuration,
                grade: certificateData.courseGrade,
                certificateId: certificateData.certificateId,
                autoprint: 'false' // Let user choose when to print
            });

            const certificateUrl = `${CERTIFICATE_CONFIG.baseUrl}/simple-certificate.html?${params.toString()}`;
            
            // Open in new window
            const certificateWindow = window.open(
                certificateUrl, 
                'certificate', 
                'width=1100,height=800,scrollbars=yes,resizable=yes'
            );
            
            if (!certificateWindow) {
                throw new Error('Pop-up blocked. Please allow pop-ups for this site to download certificates.');
            }

            return certificateWindow;

        } catch (error) {
            console.error('Error opening printable certificate:', error);
            throw error;
        }
    }

    // Generate simple PDF with basic HTML structure
    async generateSimplePDF(certificateData) {
        try {
            // Create simple certificate HTML
            const certificateHTML = `
                <div style="
                    width: 800px;
                    height: 600px;
                    padding: 40px;
                    font-family: Georgia, serif;
                    background: white;
                    text-align: center;
                    border: 3px solid #667eea;
                    position: relative;
                ">
                    <div style="margin-bottom: 30px;">
                        <div style="
                            width: 80px;
                            height: 80px;
                            background: #667eea;
                            border-radius: 50%;
                            display: inline-flex;
                            align-items: center;
                            justify-content: center;
                            color: white;
                            font-size: 30px;
                            margin-bottom: 20px;
                        ">SS</div>
                        <h1 style="
                            font-size: 36px;
                            color: #2c3e50;
                            margin: 10px 0;
                            letter-spacing: 2px;
                        ">CERTIFICATE</h1>
                        <p style="
                            font-size: 16px;
                            color: #7f8c8d;
                            text-transform: uppercase;
                            letter-spacing: 1px;
                        ">of Completion</p>
                    </div>
                    
                    <div style="flex: 1; padding: 20px 0;">
                        <p style="font-size: 18px; color: #34495e; margin: 20px 0;">This is to certify that</p>
                        <h2 style="
                            font-size: 42px;
                            color: #2c3e50;
                            margin: 20px 0;
                            text-decoration: underline;
                            text-decoration-color: #667eea;
                        ">${certificateData.studentName}</h2>
                        <p style="font-size: 18px; color: #34495e; margin: 20px 0;">has successfully completed the course</p>
                        <h3 style="
                            font-size: 28px;
                            color: #667eea;
                            margin: 20px 0;
                            font-style: italic;
                        ">${certificateData.courseName}</h3>
                        
                        <div style="
                            display: inline-block;
                            margin: 30px 0;
                            text-align: left;
                        ">
                            <p><strong>Completion Date:</strong> ${certificateData.completionDate}</p>
                            <p><strong>Duration:</strong> ${certificateData.courseDuration}</p>
                            <p><strong>Grade:</strong> ${certificateData.courseGrade}</p>
                        </div>
                        
                        <p style="font-size: 16px; color: #34495e; margin: 30px 0;">
                            This achievement demonstrates dedication to learning and mastery of the course objectives.
                        </p>
                    </div>
                    
                    <div style="
                        position: absolute;
                        bottom: 15px;
                        right: 25px;
                        font-size: 10px;
                        color: #bdc3c7;
                    ">Certificate ID: ${certificateData.certificateId}</div>
                    
                    <div style="
                        position: absolute;
                        top: 50%;
                        left: 50%;
                        transform: translate(-50%, -50%) rotate(-45deg);
                        font-size: 80px;
                        color: rgba(102, 126, 234, 0.05);
                        z-index: -1;
                        font-weight: bold;
                    ">SKILLSPARK</div>
                </div>
            `;

            // Create temporary container
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = certificateHTML;
            tempDiv.style.position = 'fixed';
            tempDiv.style.left = '-9999px';
            tempDiv.style.top = '-9999px';
            document.body.appendChild(tempDiv);

            // PDF options
            const options = {
                margin: 0.2,
                filename: `SkillSpark_Certificate_${certificateData.studentName.replace(/\s+/g, '_')}.pdf`,
                image: { type: 'jpeg', quality: 0.95 },
                html2canvas: { 
                    scale: 2,
                    logging: false,
                    useCORS: false
                },
                jsPDF: {
                    unit: 'in',
                    format: [11, 8.5],
                    orientation: 'landscape'
                }
            };

            // Generate PDF
            await html2pdf().from(tempDiv.firstElementChild).set(options).save();
            
            // Clean up
            document.body.removeChild(tempDiv);
            
            return true;

        } catch (error) {
            console.error('Error generating simple PDF:', error);
            throw error;
        }
    }

    // Generate PDF directly without iframe
    async generatePDFDirect(certificateData) {
        try {
            // Create a visible temporary container for better rendering
            const tempContainer = document.createElement('div');
            tempContainer.style.position = 'fixed';
            tempContainer.style.left = '0';
            tempContainer.style.top = '0';
            tempContainer.style.width = '800px';
            tempContainer.style.height = '600px';
            tempContainer.style.backgroundColor = 'white';
            tempContainer.style.zIndex = '-1';
            tempContainer.style.opacity = '0';
            tempContainer.innerHTML = this.createCertificateHTML(certificateData);
            document.body.appendChild(tempContainer);

            // Wait for content to render
            await new Promise(resolve => setTimeout(resolve, 1000));

            // Configure PDF options with better settings
            const opt = {
                margin: [0.3, 0.3, 0.3, 0.3],
                filename: `SkillSpark_Certificate_${certificateData.studentName.replace(/\s+/g, '_')}.pdf`,
                image: { 
                    type: 'jpeg', 
                    quality: 1.0 
                },
                html2canvas: { 
                    scale: 1.5,
                    useCORS: true,
                    allowTaint: true,
                    backgroundColor: '#ffffff',
                    letterRendering: true,
                    logging: false,
                    width: 800,
                    height: 600
                },
                jsPDF: { 
                    unit: 'in', 
                    format: [11, 8.5], 
                    orientation: 'landscape',
                    compress: true
                }
            };

            // Generate and download PDF
            const element = tempContainer.querySelector('.certificate-container');
            if (!element) {
                throw new Error('Certificate container not found');
            }

            await html2pdf().set(opt).from(element).save();
            
            // Clean up
            document.body.removeChild(tempContainer);
            
            return true;

        } catch (error) {
            console.error('Error generating PDF directly:', error);
            // Clean up on error
            const tempContainer = document.querySelector('div[style*="z-index: -1"]');
            if (tempContainer && tempContainer.parentNode) {
                tempContainer.parentNode.removeChild(tempContainer);
            }
            throw error;
        }
    }

    // Fallback iframe method
    async downloadCertificateViaIframe(certificateData) {
        try {
            // Store certificate data temporarily for the template to access
            localStorage.setItem('currentCertificate', JSON.stringify(certificateData));
            
            // Create a hidden iframe to generate the PDF
            const iframe = document.createElement('iframe');
            iframe.style.display = 'none';
            iframe.src = CERTIFICATE_CONFIG.templateUrl;
            document.body.appendChild(iframe);

            // Wait for iframe to load and trigger download
            iframe.onload = function() {
                setTimeout(() => {
                    try {
                        // Trigger download from within the iframe
                        if (iframe.contentWindow && iframe.contentWindow.downloadCertificateAsPDF) {
                            iframe.contentWindow.downloadCertificateAsPDF();
                        } else {
                            // Fallback: open in new window
                            window.open(iframe.src, '_blank');
                        }
                        
                        // Clean up
                        setTimeout(() => {
                            if (document.body.contains(iframe)) {
                                document.body.removeChild(iframe);
                            }
                        }, 3000);
                        
                    } catch (error) {
                        console.error('Error triggering certificate download:', error);
                        // Fallback: open in new window
                        window.open(iframe.src, '_blank');
                        if (document.body.contains(iframe)) {
                            document.body.removeChild(iframe);
                        }
                    }
                }, 1500);
            };

            return true;

        } catch (error) {
            console.error('Error downloading certificate via iframe:', error);
            throw error;
        }
    }

    // Show certificate preview modal
    async showCertificateModal(courseId) {
        try {
            const certificateData = await this.getCertificateData(courseId);
            
            // Create modal HTML
            const modal = this.createCertificateModal(certificateData);
            document.body.appendChild(modal);
            
            // Show modal
            setTimeout(() => {
                modal.classList.add('show');
            }, 10);

            return modal;

        } catch (error) {
            console.error('Error showing certificate modal:', error);
            throw error;
        }
    }

    // Create certificate HTML for direct PDF generation
    createCertificateHTML(certificateData) {
        return `
            <style>
                * {
                    margin: 0;
                    padding: 0;
                    box-sizing: border-box;
                }
                .certificate-container {
                    background: white;
                    width: 800px;
                    height: 600px;
                    border-radius: 15px;
                    position: relative;
                    overflow: hidden;
                    display: flex;
                    flex-direction: column;
                    padding: 50px;
                    font-family: Georgia, 'Times New Roman', serif;
                    color: #2c3e50;
                }
                .certificate-border {
                    position: absolute;
                    top: 20px;
                    left: 20px;
                    right: 20px;
                    bottom: 20px;
                    border: 3px solid #667eea;
                    border-radius: 15px;
                    z-index: 1;
                }
                .certificate-ornament {
                    position: absolute;
                    width: 80px;
                    height: 80px;
                    border: 2px solid #667eea;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: white;
                    z-index: 2;
                    font-size: 30px;
                    color: #667eea;
                }
                .certificate-ornament.top-left { top: -10px; left: -10px; }
                .certificate-ornament.top-right { top: -10px; right: -10px; }
                .certificate-ornament.bottom-left { bottom: -10px; left: -10px; }
                .certificate-ornament.bottom-right { bottom: -10px; right: -10px; }
                .certificate-header {
                    text-align: center;
                    margin-bottom: 40px;
                    z-index: 3;
                    position: relative;
                }
                .certificate-logo {
                    width: 80px;
                    height: 80px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin: 0 auto 20px;
                    box-shadow: 0 8px 25px rgba(102, 126, 234, 0.3);
                    font-size: 35px;
                    color: white;
                }
                .certificate-title {
                    font-size: 36px;
                    font-weight: bold;
                    color: #2c3e50;
                    margin-bottom: 10px;
                    letter-spacing: 2px;
                }
                .certificate-subtitle {
                    font-size: 16px;
                    color: #7f8c8d;
                    text-transform: uppercase;
                    letter-spacing: 1px;
                }
                .certificate-body {
                    flex-grow: 1;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    text-align: center;
                    z-index: 3;
                    position: relative;
                }
                .certificate-text {
                    font-size: 18px;
                    color: #34495e;
                    line-height: 1.8;
                    margin-bottom: 30px;
                }
                .student-name {
                    font-size: 42px;
                    font-weight: bold;
                    color: #2c3e50;
                    margin: 20px 0;
                    text-decoration: underline;
                    text-decoration-color: #667eea;
                    text-underline-offset: 8px;
                    text-decoration-thickness: 3px;
                }
                .course-name {
                    font-size: 28px;
                    font-weight: bold;
                    color: #667eea;
                    margin: 20px 0;
                    font-style: italic;
                }
                .completion-details {
                    margin: 30px 0;
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 20px;
                }
                .detail-item {
                    text-align: center;
                    padding: 15px;
                    background: #f8f9fa;
                    border-radius: 10px;
                    border-left: 4px solid #667eea;
                }
                .detail-label {
                    font-size: 12px;
                    text-transform: uppercase;
                    color: #7f8c8d;
                    letter-spacing: 1px;
                    margin-bottom: 5px;
                }
                .detail-value {
                    font-size: 16px;
                    font-weight: bold;
                    color: #2c3e50;
                }
                .certificate-footer {
                    display: grid;
                    grid-template-columns: 1fr 1fr 1fr;
                    gap: 40px;
                    margin-top: 50px;
                    z-index: 3;
                    position: relative;
                }
                .signature-section {
                    text-align: center;
                }
                .signature-line {
                    width: 100%;
                    height: 2px;
                    background: #bdc3c7;
                    margin-bottom: 10px;
                }
                .signature-name {
                    font-size: 16px;
                    font-weight: bold;
                    color: #2c3e50;
                    margin-bottom: 5px;
                }
                .signature-title {
                    font-size: 12px;
                    color: #7f8c8d;
                    text-transform: uppercase;
                    letter-spacing: 1px;
                }
                .certificate-id {
                    position: absolute;
                    bottom: 15px;
                    right: 25px;
                    font-size: 10px;
                    color: #bdc3c7;
                    z-index: 3;
                }
                .watermark {
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%) rotate(-45deg);
                    font-size: 120px;
                    color: rgba(102, 126, 234, 0.05);
                    z-index: 1;
                    pointer-events: none;
                    font-weight: bold;
                }
            </style>
            <div class="certificate-container">
                <div class="certificate-border"></div>
                <div class="certificate-ornament top-left">★</div>
                <div class="certificate-ornament top-right">♦</div>
                <div class="certificate-ornament bottom-left">◆</div>
                <div class="certificate-ornament bottom-right">❖</div>
                <div class="watermark">SKILLSPARK</div>
                <div class="certificate-header">
                    <div class="certificate-logo">∞</div>
                    <h1 class="certificate-title">CERTIFICATE</h1>
                    <p class="certificate-subtitle">of Completion</p>
                </div>
                <div class="certificate-body">
                    <p class="certificate-text">This is to certify that</p>
                    <h2 class="student-name">${certificateData.studentName}</h2>
                    <p class="certificate-text">has successfully completed the course</p>
                    <h3 class="course-name">${certificateData.courseName}</h3>
                    <div class="completion-details">
                        <div class="detail-item">
                            <div class="detail-label">Completion Date</div>
                            <div class="detail-value">${certificateData.completionDate}</div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">Duration</div>
                            <div class="detail-value">${certificateData.courseDuration}</div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">Grade</div>
                            <div class="detail-value">${certificateData.courseGrade}</div>
                        </div>
                    </div>
                    <p class="certificate-text">This achievement demonstrates dedication to learning and mastery of the course objectives.</p>
                </div>
                <div class="certificate-footer">
                    <div class="signature-section">
                        <div class="signature-line"></div>
                        <div class="signature-name">Dr. Sarah Johnson</div>
                        <div class="signature-title">Course Instructor</div>
                    </div>
                    <div class="signature-section">
                        <div class="signature-line"></div>
                        <div class="signature-name">Prof. Michael Chen</div>
                        <div class="signature-title">Academic Director</div>
                    </div>
                    <div class="signature-section">
                        <div class="signature-line"></div>
                        <div class="signature-name">SkillSpark Academy</div>
                        <div class="signature-title">Institution Seal</div>
                    </div>
                </div>
                <div class="certificate-id">Certificate ID: ${certificateData.certificateId}</div>
            </div>
        `;
    }

    // Create certificate modal element
    createCertificateModal(certificateData) {
        const modal = document.createElement('div');
        modal.className = 'certificate-modal';
        modal.innerHTML = `
            <div class="certificate-modal-overlay" onclick="closeCertificateModal()"></div>
            <div class="certificate-modal-content">
                <div class="certificate-modal-header">
                    <h3><i class="fas fa-certificate"></i> Certificate Preview</h3>
                    <button class="certificate-modal-close" onclick="closeCertificateModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="certificate-modal-body">
                    <div class="certificate-preview">
                        <div class="certificate-preview-header">
                            <div class="preview-logo">
                                <i class="fas fa-graduation-cap"></i>
                            </div>
                            <h2>CERTIFICATE</h2>
                            <p>of Completion</p>
                        </div>
                        <div class="certificate-preview-content">
                            <p>This is to certify that</p>
                            <h3 class="preview-student-name">${certificateData.studentName}</h3>
                            <p>has successfully completed the course</p>
                            <h4 class="preview-course-name">${certificateData.courseName}</h4>
                            <div class="preview-details">
                                <div class="preview-detail">
                                    <span class="label">Completion Date:</span>
                                    <span class="value">${certificateData.completionDate}</span>
                                </div>
                                <div class="preview-detail">
                                    <span class="label">Duration:</span>
                                    <span class="value">${certificateData.courseDuration}</span>
                                </div>
                                <div class="preview-detail">
                                    <span class="label">Grade:</span>
                                    <span class="value">${certificateData.courseGrade}</span>
                                </div>
                            </div>
                            <p class="certificate-id-preview">Certificate ID: ${certificateData.certificateId}</p>
                        </div>
                    </div>
                </div>
                <div class="certificate-modal-footer">
                    <button class="btn btn-outline" onclick="closeCertificateModal()">
                        <i class="fas fa-times"></i> Close
                    </button>
                    <button class="btn" onclick="viewCertificateFromModal(${certificateData.courseId})">
                        <i class="fas fa-external-link-alt"></i> View Full Certificate
                    </button>
                    <button class="btn" onclick="downloadCertificateFromModal(${certificateData.courseId})">
                        <i class="fas fa-download"></i> Download PDF
                    </button>
                </div>
            </div>
        `;

        // Add styles for the modal
        const style = document.createElement('style');
        style.textContent = `
            .certificate-modal {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                z-index: 10000;
                opacity: 0;
                visibility: hidden;
                transition: all 0.3s ease;
            }

            .certificate-modal.show {
                opacity: 1;
                visibility: visible;
            }

            .certificate-modal-overlay {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.5);
                backdrop-filter: blur(5px);
            }

            .certificate-modal-content {
                position: relative;
                background: white;
                width: 90%;
                max-width: 600px;
                margin: 5% auto;
                border-radius: 15px;
                box-shadow: 0 20px 60px rgba(0,0,0,0.3);
                transform: translateY(-20px);
                transition: transform 0.3s ease;
            }

            .certificate-modal.show .certificate-modal-content {
                transform: translateY(0);
            }

            .certificate-modal-header {
                padding: 20px;
                border-bottom: 1px solid #eee;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }

            .certificate-modal-header h3 {
                margin: 0;
                color: #2c3e50;
                font-size: 18px;
            }

            .certificate-modal-close {
                background: none;
                border: none;
                font-size: 18px;
                cursor: pointer;
                color: #7f8c8d;
                padding: 5px;
            }

            .certificate-modal-close:hover {
                color: #e74c3c;
            }

            .certificate-modal-body {
                padding: 30px;
            }

            .certificate-preview {
                text-align: center;
                padding: 30px;
                border: 2px solid #667eea;
                border-radius: 10px;
                background: linear-gradient(135deg, #f8f9ff 0%, #fff 100%);
            }

            .certificate-preview-header .preview-logo {
                width: 60px;
                height: 60px;
                background: linear-gradient(135deg, #667eea, #764ba2);
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                margin: 0 auto 15px;
                color: white;
                font-size: 24px;
            }

            .certificate-preview-header h2 {
                font-size: 28px;
                margin: 10px 0 5px;
                color: #2c3e50;
                letter-spacing: 2px;
            }

            .certificate-preview-header p {
                color: #7f8c8d;
                text-transform: uppercase;
                font-size: 14px;
                letter-spacing: 1px;
                margin-bottom: 20px;
            }

            .certificate-preview-content p {
                margin: 10px 0;
                color: #34495e;
            }

            .preview-student-name {
                font-size: 24px;
                color: #2c3e50;
                margin: 15px 0;
                text-decoration: underline;
                text-decoration-color: #667eea;
            }

            .preview-course-name {
                font-size: 20px;
                color: #667eea;
                margin: 15px 0;
                font-style: italic;
            }

            .preview-details {
                margin: 20px 0;
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
                gap: 15px;
            }

            .preview-detail {
                text-align: center;
            }

            .preview-detail .label {
                display: block;
                font-size: 12px;
                color: #7f8c8d;
                text-transform: uppercase;
                margin-bottom: 5px;
            }

            .preview-detail .value {
                font-weight: bold;
                color: #2c3e50;
            }

            .certificate-id-preview {
                font-size: 12px;
                color: #bdc3c7;
                margin-top: 20px;
            }

            .certificate-modal-footer {
                padding: 20px;
                border-top: 1px solid #eee;
                display: flex;
                justify-content: flex-end;
                gap: 10px;
            }

            @media (max-width: 768px) {
                .certificate-modal-content {
                    width: 95%;
                    margin: 2% auto;
                }
                
                .certificate-modal-footer {
                    flex-direction: column;
                }
                
                .preview-details {
                    grid-template-columns: 1fr;
                }
            }
        `;
        
        modal.appendChild(style);
        return modal;
    }
}

// Global certificate manager instance
const certificateManager = new CertificateManager();

// Global functions for certificate operations
window.generateCertificate = async function(courseId) {
    try {
        return await certificateManager.getCertificateData(courseId);
    } catch (error) {
        console.error('Certificate generation error:', error);
        throw error;
    }
};

window.viewCertificate = async function(courseId) {
    try {
        return await certificateManager.viewCertificate(courseId);
    } catch (error) {
        console.error('Certificate view error:', error);
        showAlert(`Unable to view certificate: ${error.message}`, 'error');
    }
};

window.downloadCertificate = async function(courseId) {
    try {
        await certificateManager.downloadCertificate(courseId);
        showAlert('Certificate download started!', 'success');
    } catch (error) {
        console.error('Certificate download error:', error);
        showAlert(`Unable to download certificate: ${error.message}`, 'error');
    }
};

window.showCertificatePreview = async function(courseId) {
    try {
        return await certificateManager.showCertificateModal(courseId);
    } catch (error) {
        console.error('Certificate preview error:', error);
        showAlert(`Unable to show certificate preview: ${error.message}`, 'error');
    }
};

// Modal management functions
window.closeCertificateModal = function() {
    const modal = document.querySelector('.certificate-modal');
    if (modal) {
        modal.classList.remove('show');
        setTimeout(() => {
            modal.remove();
        }, 300);
    }
};

window.viewCertificateFromModal = function(courseId) {
    closeCertificateModal();
    viewCertificate(courseId);
};

window.downloadCertificateFromModal = function(courseId) {
    closeCertificateModal();
    downloadCertificate(courseId);
};

// Validation function to check if certificates are available
window.canGenerateCertificate = async function(courseId) {
    try {
        const validation = await certificateManager.validateCourseCompletion(courseId);
        return validation.isValid;
    } catch (error) {
        return false;
    }
};

// Export for module usage if needed
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CertificateManager, certificateManager };
}