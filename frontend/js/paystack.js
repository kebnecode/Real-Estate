// PayStack Payment Integration

class PayStackIntegration {
    constructor() {
        this.publicKey = '';
        this.isInitialized = false;
        this.scriptLoaded = false;
    }

    async initialize() {
        try {
            // Load PayStack script
            await this.loadPayStackScript();
            
            // Load configuration
            await this.loadConfiguration();
            
            this.isInitialized = true;
            return true;
        } catch (error) {
            console.error('Failed to initialize PayStack integration:', error);
            throw error;
        }
    }

    async loadPayStackScript() {
        if (this.scriptLoaded) return;

        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://js.paystack.co/v1/inline.js';
            script.onload = () => {
                this.scriptLoaded = true;
                resolve();
            };
            script.onerror = () => reject(new Error('Failed to load PayStack script'));
            document.head.appendChild(script);
        });
    }

    async loadConfiguration() {
        try {
            // In a real application, this would load from secure configuration
            // For demo purposes, we'll use placeholder values
            this.publicKey = 'pk_test_1234567890abcdef'; // Demo key
            console.log('PayStack integration initialized');
        } catch (error) {
            console.error('Failed to load PayStack configuration:', error);
            throw error;
        }
    }

    async initializeTransaction(transactionData) {
        try {
            if (!this.isInitialized) {
                await this.initialize();
            }

            const payload = {
                key: this.publicKey,
                email: transactionData.email,
                amount: transactionData.amount, // Amount in kobo (Naira * 100)
                currency: transactionData.currency || 'NGN',
                reference: transactionData.reference || this.generateReference(),
                callback: (response) => {
                    this.handlePaymentCallback(response, transactionData);
                },
                onClose: () => {
                    this.handlePaymentClose(transactionData);
                },
                metadata: transactionData.metadata || {}
            };

            // Add optional fields
            if (transactionData.first_name) {
                payload.firstname = transactionData.first_name;
            }
            
            if (transactionData.last_name) {
                payload.lastname = transactionData.last_name;
            }

            if (transactionData.phone) {
                payload.phone = transactionData.phone;
            }

            if (transactionData.callback_url) {
                payload.callback_url = transactionData.callback_url;
            }

            // Open PayStack payment modal
            const handler = PaystackPop.setup(payload);
            handler.openIframe();

            return {
                success: true,
                reference: payload.reference,
                message: 'Payment modal opened'
            };
        } catch (error) {
            console.error('Failed to initialize PayStack transaction:', error);
            throw error;
        }
    }

    async verifyTransaction(reference) {
        try {
            // In a real application, this would call your backend
            // which would then verify with PayStack API
            const response = await this.simulateApiCall(`/verify/${reference}`, 'GET');
            
            return {
                success: true,
                status: response.status,
                amount: response.amount,
                currency: response.currency,
                paid_at: response.paid_at,
                transaction_date: response.transaction_date,
                reference: response.reference,
                domain: response.domain,
                gateway_response: response.gateway_response,
                channel: response.channel,
                ip_address: response.ip_address,
                fees: response.fees
            };
        } catch (error) {
            console.error('Failed to verify PayStack transaction:', error);
            throw error;
        }
    }

    async getTransaction(transactionId) {
        try {
            const response = await this.simulateApiCall(`/transaction/${transactionId}`, 'GET');
            
            return {
                success: true,
                transaction: response
            };
        } catch (error) {
            console.error('Failed to get PayStack transaction:', error);
            throw error;
        }
    }

    async listTransactions(filters = {}) {
        try {
            const queryParams = new URLSearchParams();
            
            if (filters.perPage) queryParams.append('perPage', filters.perPage);
            if (filters.page) queryParams.append('page', filters.page);
            if (filters.customer) queryParams.append('customer', filters.customer);
            if (filters.status) queryParams.append('status', filters.status);
            if (filters.from) queryParams.append('from', filters.from);
            if (filters.to) queryParams.append('to', filters.to);

            const response = await this.simulateApiCall(`/transaction?${queryParams}`, 'GET');
            
            return {
                success: true,
                transactions: response,
                pagination: {
                    page: filters.page || 1,
                    perPage: filters.perPage || 50,
                    total: response.length
                }
            };
        } catch (error) {
            console.error('Failed to list PayStack transactions:', error);
            throw error;
        }
    }

    async createCustomer(customerData) {
        try {
            const payload = {
                email: customerData.email,
                first_name: customerData.first_name || '',
                last_name: customerData.last_name || '',
                phone: customerData.phone || '',
                metadata: customerData.metadata || {}
            };

            const response = await this.simulateApiCall('/customer', 'POST', payload);
            
            return {
                success: true,
                customer: response
            };
        } catch (error) {
            console.error('Failed to create PayStack customer:', error);
            throw error;
        }
    }

    async getCustomer(customerIdOrEmail) {
        try {
            const response = await this.simulateApiCall(`/customer/${customerIdOrEmail}`, 'GET');
            
            return {
                success: true,
                customer: response
            };
        } catch (error) {
            console.error('Failed to get PayStack customer:', error);
            throw error;
        }
    }

    async createPaymentPlan(planData) {
        try {
            const payload = {
                name: planData.name,
                amount: planData.amount, // Amount in kobo
                interval: planData.interval || 'monthly',
                description: planData.description || '',
                currency: planData.currency || 'NGN'
            };

            if (planData.invoice_limit) {
                payload.invoice_limit = planData.invoice_limit;
            }

            const response = await this.simulateApiCall('/plan', 'POST', payload);
            
            return {
                success: true,
                plan: response
            };
        } catch (error) {
            console.error('Failed to create PayStack payment plan:', error);
            throw error;
        }
    }

    async createSubscription(subscriptionData) {
        try {
            const payload = {
                customer: subscriptionData.customer,
                plan: subscriptionData.plan
            };

            if (subscriptionData.start_date) {
                payload.start_date = subscriptionData.start_date;
            }

            const response = await this.simulateApiCall('/subscription', 'POST', payload);
            
            return {
                success: true,
                subscription: response
            };
        } catch (error) {
            console.error('Failed to create PayStack subscription:', error);
            throw error;
        }
    }

    async chargeAuthorization(chargeData) {
        try {
            const payload = {
                authorization_code: chargeData.authorization_code,
                email: chargeData.email,
                amount: chargeData.amount // Amount in kobo
            };

            if (chargeData.reference) {
                payload.reference = chargeData.reference;
            }

            const response = await this.simulateApiCall('/transaction/charge_authorization', 'POST', payload);
            
            return {
                success: true,
                transaction: response
            };
        } catch (error) {
            console.error('Failed to charge PayStack authorization:', error);
            throw error;
        }
    }

    async refundTransaction(refundData) {
        try {
            const payload = {
                transaction: refundData.transaction
            };

            if (refundData.amount) {
                payload.amount = refundData.amount; // Amount in kobo
            }

            const response = await this.simulateApiCall('/refund', 'POST', payload);
            
            return {
                success: true,
                refund: response
            };
        } catch (error) {
            console.error('Failed to refund PayStack transaction:', error);
            throw error;
        }
    }

    async getBanks(country = 'nigeria') {
        try {
            const response = await this.simulateApiCall(`/bank?country=${country}&perPage=100`, 'GET');
            
            return {
                success: true,
                banks: response
            };
        } catch (error) {
            console.error('Failed to get PayStack banks:', error);
            throw error;
        }
    }

    async resolveAccountNumber(accountNumber, bankCode) {
        try {
            const payload = {
                account_number: accountNumber,
                bank_code: bankCode
            };

            const response = await this.simulateApiCall('/bank/resolve', 'POST', payload);
            
            return {
                success: true,
                account: response
            };
        } catch (error) {
            console.error('Failed to resolve PayStack account number:', error);
            throw error;
        }
    }

    async createTransferRecipient(recipientData) {
        try {
            const payload = {
                type: recipientData.type || 'nuban',
                name: recipientData.name,
                account_number: recipientData.account_number,
                bank_code: recipientData.bank_code,
                currency: recipientData.currency || 'NGN'
            };

            const response = await this.simulateApiCall('/transferrecipient', 'POST', payload);
            
            return {
                success: true,
                recipient: response
            };
        } catch (error) {
            console.error('Failed to create PayStack transfer recipient:', error);
            throw error;
        }
    }

    async initiateTransfer(transferData) {
        try {
            const payload = {
                source: transferData.source || 'balance',
                amount: transferData.amount, // Amount in kobo
                recipient: transferData.recipient,
                reason: transferData.reason || ''
            };

            if (transferData.reference) {
                payload.reference = transferData.reference;
            }

            const response = await this.simulateApiCall('/transfer', 'POST', payload);
            
            return {
                success: true,
                transfer: response
            };
        } catch (error) {
            console.error('Failed to initiate PayStack transfer:', error);
            throw error;
        }
    }

    handlePaymentCallback(response, transactionData) {
        console.log('PayStack payment callback:', response);
        
        if (response.status === 'success') {
            this.showNotification('Payment successful!', 'success');
            
            // Call success callback if provided
            if (transactionData.onSuccess) {
                transactionData.onSuccess(response);
            }
        } else {
            this.showNotification('Payment failed. Please try again.', 'error');
            
            // Call error callback if provided
            if (transactionData.onError) {
                transactionData.onError(response);
            }
        }
    }

    handlePaymentClose(transactionData) {
        console.log('PayStack payment modal closed');
        
        // Call close callback if provided
        if (transactionData.onClose) {
            transactionData.onClose();
        }
    }

    // Simulate API calls for demo purposes
    async simulateApiCall(endpoint, method = 'GET', data = null) {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Mock responses based on endpoint
        if (endpoint.includes('/verify/') && method === 'GET') {
            return {
                status: 'success',
                message: 'Verification successful',
                amount: 100000, // 1000 NGN in kobo
                currency: 'NGN',
                paid_at: new Date().toISOString(),
                transaction_date: new Date().toISOString(),
                reference: endpoint.split('/verify/')[1],
                domain: 'test',
                gateway_response: 'Successful',
                channel: 'card',
                ip_address: '127.0.0.1',
                fees: 1500 // 15 NGN in kobo
            };
        }

        if (endpoint === '/bank' && method === 'GET') {
            return [
                {
                    id: 1,
                    name: 'Access Bank',
                    slug: 'access-bank',
                    code: '044',
                    longcode: '044',
                    gateway: 'emoney',
                    pay_with_bank: false,
                    active: true,
                    country: 'Nigeria',
                    currency: 'NGN',
                    type: 'nuban'
                },
                {
                    id: 2,
                    name: 'First Bank of Nigeria',
                    slug: 'first-bank-of-nigeria',
                    code: '011',
                    longcode: '011',
                    gateway: 'emoney',
                    pay_with_bank: false,
                    active: true,
                    country: 'Nigeria',
                    currency: 'NGN',
                    type: 'nuban'
                },
                {
                    id: 3,
                    name: 'Guaranty Trust Bank',
                    slug: 'guaranty-trust-bank',
                    code: '058',
                    longcode: '058',
                    gateway: 'emoney',
                    pay_with_bank: false,
                    active: true,
                    country: 'Nigeria',
                    currency: 'NGN',
                    type: 'nuban'
                }
            ];
        }

        if (endpoint === '/bank/resolve' && method === 'POST') {
            return {
                account_number: data.account_number,
                account_name: 'Demo Account Name',
                bank_id: 1
            };
        }

        // Default mock response
        return {
            success: true,
            message: 'Mock response for ' + endpoint
        };
    }

    generateReference() {
        return 'RET_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `alert alert-${type} alert-dismissible fade show position-fixed top-0 start-50 translate-middle-x mt-3`;
        notification.style.zIndex = '9999';
        notification.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
    }

    formatAmount(amount, currency = 'NGN') {
        // Convert from kobo to Naira
        const nairaAmount = amount / 100;
        return new Intl.NumberFormat('en-NG', {
            style: 'currency',
            currency: currency
        }).format(nairaAmount);
    }

    formatReference(reference) {
        if (!reference) return '';
        return reference.toUpperCase();
    }
}

// Export for use in main application
window.PayStackIntegration = PayStackIntegration;
