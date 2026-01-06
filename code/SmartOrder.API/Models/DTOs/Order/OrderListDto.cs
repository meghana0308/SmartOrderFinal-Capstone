namespace SmartOrder.API.Models.DTOs.Orders;

public class OrderListDto
{
    public int OrderId { get; set; }
    public DateTime OrderDate { get; set; }
    public string Status { get; set; } = null!;
    public string PaymentStatus { get; set; } = null!;
    public string PaymentMode { get; set; } = null!;
    public decimal TotalAmount { get; set; }
    
    // Invoice info
    public int? InvoiceId { get; set; }
    public string? InvoiceNumber { get; set; }

    public List<OrderItemViewDto> Items { get; set; } = new();
}
