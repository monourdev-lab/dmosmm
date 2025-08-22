import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token');

  if (!token) {
    return NextResponse.json({ error: 'Missing token' }, { status: 400 });
  }

  // Create a simple mock approval page
  const mockApprovalPage = `
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>موافقة دفع PayPal - تجريبي</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          margin: 0;
          padding: 20px;
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .container {
          background: white;
          padding: 40px;
          border-radius: 16px;
          box-shadow: 0 20px 40px rgba(0,0,0,0.1);
          max-width: 500px;
          width: 100%;
          text-align: center;
        }
        
        .paypal-logo {
          font-size: 28px;
          font-weight: bold;
          color: #003087;
          margin-bottom: 20px;
        }
        
        .mock-badge {
          background: #fbbf24;
          color: #92400e;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
          margin-bottom: 20px;
          display: inline-block;
        }
        
        h1 {
          color: #1f2937;
          margin-bottom: 16px;
          font-size: 24px;
        }
        
        p {
          color: #6b7280;
          margin-bottom: 30px;
          line-height: 1.6;
        }
        
        .amount {
          font-size: 32px;
          font-weight: bold;
          color: #059669;
          margin: 20px 0;
        }
        
        .buttons {
          display: flex;
          gap: 16px;
          justify-content: center;
          flex-wrap: wrap;
        }
        
        button {
          padding: 12px 24px;
          border: none;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          min-width: 120px;
        }
        
        .approve-btn {
          background: #0070ba;
          color: white;
        }
        
        .approve-btn:hover {
          background: #005ea6;
        }
        
        .cancel-btn {
          background: #f3f4f6;
          color: #374151;
          border: 1px solid #d1d5db;
        }
        
        .cancel-btn:hover {
          background: #e5e7eb;
        }
        
        .order-details {
          background: #f9fafb;
          border-radius: 8px;
          padding: 16px;
          margin: 20px 0;
          text-align: right;
        }
        
        .detail-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 8px;
        }
        
        .detail-row:last-child {
          margin-bottom: 0;
          font-weight: bold;
          border-top: 1px solid #e5e7eb;
          padding-top: 8px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="paypal-logo">PayPal</div>
        <div class="mock-badge">🧪 وضع تجريبي</div>
        
        <h1>تأكيد الدفع</h1>
        <p>هذا دفع تجريبي للتطوير. لن يتم خصم أي مبلغ فعلي.</p>
        
        <div class="order-details">
          <div class="detail-row">
            <span>رقم الطلب:</span>
            <span><code>${token}</code></span>
          </div>
          <div class="detail-row">
            <span>طريقة الدفع:</span>
            <span>PayPal (تجريبي)</span>
          </div>
          <div class="detail-row">
            <span>المبلغ الإجمالي:</span>
            <span class="amount">$299.99</span>
          </div>
        </div>
        
        <div class="buttons">
          <button class="approve-btn" onclick="approvePayment()">
            ✅ موافقة على الدفع
          </button>
          <button class="cancel-btn" onclick="cancelPayment()">
            ❌ إلغاء
          </button>
        </div>
      </div>
      
      <script>
        function approvePayment() {
          // Simulate successful payment
          alert('🎉 تم تأكيد الدفع بنجاح!\\n\\nسيتم توجيهك إلى صفحة النجاح.');
          
          // Redirect to success page
          setTimeout(() => {
            window.location.href = '/dashboard/billing?success=true&paypal=mock&token=${token}';
          }, 1000);
        }
        
        function cancelPayment() {
          // Simulate cancelled payment
          alert('❌ تم إلغاء الدفع');
          
          // Redirect back to marketplace
          setTimeout(() => {
            window.location.href = '/marketplace?cancelled=true&reason=user_cancelled';
          }, 1000);
        }
      </script>
    </body>
    </html>
  `;

  return new Response(mockApprovalPage, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
    },
  });
}
