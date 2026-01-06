using Xunit;
using Microsoft.EntityFrameworkCore;
using SmartOrder.API.Services;
using SmartOrder.API.Data;
using SmartOrder.API.Models.Entities;
using SmartOrder.API.Enums;
using System;
using System.Threading.Tasks;
using System.Collections.Generic;

namespace SmartOrder.API.Tests.Services
{
    public class InvoiceServiceTests : IDisposable
    {
        private readonly InvoiceService _invoiceService;
        private readonly ApplicationDbContext _context;

        public InvoiceServiceTests()
        {
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;
            _context = new ApplicationDbContext(options);
            _invoiceService = new InvoiceService(_context);
        }

        public void Dispose() => _context.Dispose();

        // ❌ CRITICAL: Invoice not found throws exception
        [Fact]
        public async Task GetInvoice_FailsIfNotFound()
        {
            await Assert.ThrowsAsync<KeyNotFoundException>(() => _invoiceService.GetInvoiceByOrderIdAsync(999));
        }
    }
}
